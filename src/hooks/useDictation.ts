import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { useLanguage } from '@/src/i18n/LanguageContext';
import {
  bestDictation,
  NEAR_MIN_PEAK,
  NEAR_RATIO,
  nearAlternatives,
  type DictatedMovement,
  type DictationOptions,
} from '@/src/utils/dictation';
import { listenOptions, pickLocale, speechAvailable, speechModule, type SpeechEvents } from '@/src/utils/speech';

export type DictationPhase = 'idle' | 'starting' | 'listening' | 'denied' | 'notHeard' | 'failed';

type Heard = { text: string; movement: DictatedMovement };

/**
 * Ways to listen, best first. A phone can say it recognizes on-device and
 * still fail at once (language not downloaded), and some audio hardware
 * refuses voice processing. A way that fails right away is skipped for the
 * rest of the app session.
 *
 * On Android voice processing does not apply, so the last way asks Google's
 * recognizer by name: some tablets (Samsung, Lenovo) default to a recognizer
 * that opens and closes at once without hearing anything. That last way is
 * also a single take, in case the phone's recognizer cannot do continuous.
 *
 * On Android 13+ the first ways are continuous: Google's recognizer ends a
 * single take at the first short pause ("gasté… cincuenta mil" got cut after
 * "gasté"), so here the take keeps the mic open and ends itself (see below).
 */
type Rung = 'device' | 'system' | 'plain';
const GOOGLE_RECOGNIZER = 'com.google.android.googlequicksearchbox';
const CONTINUOUS = Platform.OS === 'android' && Number(Platform.Version) >= 33;
const RUNGS: Record<
  Rung,
  { onDevice: boolean; voiceProcessing: boolean; service?: string; continuous: boolean }
> = {
  device: { onDevice: true, voiceProcessing: true, continuous: CONTINUOUS },
  system: { onDevice: false, voiceProcessing: true, continuous: CONTINUOUS },
  plain: {
    onDevice: false,
    voiceProcessing: false,
    service: Platform.OS === 'android' ? GOOGLE_RECOGNIZER : undefined,
    continuous: false,
  },
};
const failedRungs = new Set<Rung>();
/** A take that ends this soon without the mic ever reporting a level did not really start. */
const QUICK_FAIL_MS = 2500;
const INSTANT_FAIL_MS = 1000;
const RETRY_DELAY_MS = 400;
/**
 * The recognizer gave up on silence (the person had not started talking yet):
 * listen again, quietly, as long as the tap was this recent.
 */
const PATIENCE_MS = 7000;
const MAX_RELISTENS = 2;
/**
 * A TV or radio never goes quiet, so the recognizer's own end-of-speech never
 * comes. Once what was said close to the phone reads as a movement (amount and
 * description), the take ends this long after the person's last word…
 */
const SETTLE_MS = 1800;
/** …a continuous take with words that do not read as a movement yet waits a bit longer… */
const TRAIL_MS = 2600;
/** …one where nobody has talked yet ends after this… */
const NO_SPEECH_MS = 7000;
/** …and no take runs longer than this. */
const MAX_TAKE_MS = 8000;
const MAX_CONTINUOUS_TAKE_MS = 14000;

/**
 * Listen once and read the sentence as a movement. `onHeard` gets the guess
 * that makes most sense (see bestDictation); nothing is saved here.
 */
export function useDictation(
  options: DictationOptions & { vocabulary: string[]; onHeard: (heard: Heard) => void }
) {
  const { language } = useLanguage();
  const [phase, setPhase] = useState<DictationPhase>('idle');
  const [transcript, setTranscript] = useState('');
  /** 0..1, how loud the voice is right now. */
  const [level, setLevel] = useState(0);
  const available = useRef(speechAvailable()).current;

  // Latest values for the native listeners, which are attached once.
  const latest = useRef(options);
  latest.current = options;
  const lastAlternatives = useRef<{ transcript: string; confidence?: number }[]>([]);
  const delivered = useRef(false);
  const active = useRef(false);
  const take = useRef<{
    lang: string;
    rungs: Rung[];
    startedAt: number;
    tappedAt: number;
    relistens: number;
  } | null>(null);
  /** The mic reported a level in this attempt: the recognizer did listen. */
  const heardAudio = useRef(false);
  /** The person (or a timer) asked to finish: an end now is not a reason to listen again. */
  const stopping = useRef(false);
  /** Continuous takes: the finished segments, joined. */
  const committed = useRef('');
  // The failed take's own "end" arrives after the retry starts: skip it.
  const retrying = useRef(false);
  // Volume gate: how loud the mic was while each word of the first guess came in.
  const wordLevels = useRef<number[]>([]);
  const prevWords = useRef<string[]>([]);
  const segmentPeak = useRef(-2);
  const takePeak = useRef(-2);
  const lastRaw = useRef(-2);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maxTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (settleTimer.current) clearTimeout(settleTimer.current);
    if (maxTimer.current) clearTimeout(maxTimer.current);
    settleTimer.current = null;
    maxTimer.current = null;
  }, []);

  /** Ends the take with what was heard (same as the person tapping stop). */
  const finishTake = useCallback(() => {
    clearTimers();
    stopping.current = true;
    const mod = speechModule();
    if (mod && active.current) mod.stop();
  }, [clearTimers]);

  /** Tags the words of the newest first guess with the loudness they came in at. */
  const trackLevels = useCallback((top: string) => {
    const words = top.trim() ? top.trim().split(/\s+/) : [];
    const prev = prevWords.current;
    let same = 0;
    while (same < words.length && same < prev.length && words[same] === prev[same]) same++;
    const seg = segmentPeak.current;
    const levels = wordLevels.current.slice(0, same);
    for (let i = same; i < words.length; i++) levels.push(Math.max(seg, wordLevels.current[i] ?? -2));
    wordLevels.current = levels;
    prevWords.current = words;
    // The next words start at whatever the mic hears now.
    segmentPeak.current = lastRaw.current;
    return seg;
  }, []);

  /** Ends the take this long from now, unless something re-arms it first. */
  const armSettle = useCallback(
    (ms: number) => {
      if (settleTimer.current) clearTimeout(settleTimer.current);
      settleTimer.current = setTimeout(finishTake, ms);
    },
    [finishTake]
  );

  const isContinuous = useCallback(() => {
    const rung = take.current?.rungs[0];
    return rung ? RUNGS[rung].continuous : false;
  }, []);

  const listen = useCallback((lang: string, rung: Rung) => {
    const mod = speechModule();
    if (!mod) return;
    const { onDevice, voiceProcessing, service, continuous } = RUNGS[rung];
    heardAudio.current = false;
    committed.current = '';
    mod.start(
      listenOptions(lang, onDevice, latest.current.vocabulary, voiceProcessing, service, continuous)
    );
  }, []);

  /**
   * The take ended before hearing any words. If the mic never reported a
   * level, this way to listen does not work here: try the next one. If it did,
   * the person just had not started talking: listen again the same way.
   */
  const retryNextRung = useCallback((silent: boolean): boolean => {
    const current = take.current;
    if (!current || lastAlternatives.current.length || stopping.current) return false;
    const now = Date.now();
    let rest: Rung[];
    let relistens = current.relistens;
    const elapsed = now - current.startedAt;
    // Under a second is no chance to talk at all, levels or not.
    if (elapsed < INSTANT_FAIL_MS || (elapsed <= QUICK_FAIL_MS && (!silent || !heardAudio.current))) {
      const [failed, ...others] = current.rungs;
      if (failed) failedRungs.add(failed);
      rest = others;
    } else if (
      silent &&
      heardAudio.current &&
      relistens < MAX_RELISTENS &&
      now - current.tappedAt < PATIENCE_MS
    ) {
      rest = current.rungs;
      relistens++;
    } else return false;
    if (!rest.length) return false;
    retrying.current = true;
    take.current = { ...current, rungs: rest, startedAt: now, relistens };
    // Let the native side finish closing the failed take; starting again in
    // the same tick gets the new one torn down with it.
    setTimeout(() => {
      if (!active.current || take.current?.rungs[0] !== rest[0]) return;
      try {
        if (take.current) take.current.startedAt = Date.now();
        listen(current.lang, rest[0]);
      } catch {
        retrying.current = false;
        active.current = false;
        setPhase('failed');
      }
    }, RETRY_DELAY_MS);
    return true;
  }, [listen]);

  const deliver = useCallback((alternatives: { transcript: string; confidence?: number }[]) => {
    if (delivered.current) return;
    const { onHeard, vocabulary: _v, ...parseOptions } = latest.current;
    const near = nearAlternatives(alternatives, wordLevels.current);
    const best = bestDictation(near.length ? near : alternatives, { ...parseOptions, now: new Date() });
    if (!best) return;
    delivered.current = true;
    onHeard(best);
  }, []);

  useEffect(() => {
    const mod = speechModule();
    if (!mod) return;
    const subs = [
      mod.addListener('start', () => {
        retrying.current = false;
        if (!active.current) return;
        setPhase('listening');
        const continuous = isContinuous();
        if (maxTimer.current) clearTimeout(maxTimer.current);
        maxTimer.current = setTimeout(finishTake, continuous ? MAX_CONTINUOUS_TAKE_MS : MAX_TAKE_MS);
        // A continuous take never ends on its own: give up if nobody talks.
        if (continuous && !lastAlternatives.current.length) armSettle(NO_SPEECH_MS);
      }),
      mod.addListener('result', (ev: SpeechEvents['result']) => {
        if (!active.current || retrying.current) return;
        const continuous = isContinuous();
        const prefix = continuous ? committed.current : '';
        const alternatives = ev.results
          .map((r) => ({
            transcript: [prefix, r.transcript.trim()].filter(Boolean).join(' '),
            confidence: r.confidence,
          }))
          .filter((a) => a.transcript);
        if (!alternatives.length) return;
        lastAlternatives.current = alternatives;
        const seg = trackLevels(alternatives[0].transcript);
        setTranscript(alternatives[0].transcript);
        if (ev.isFinal) {
          if (!continuous) {
            clearTimers();
            deliver(alternatives);
            return;
          }
          // One segment done; the next one's words come after it.
          committed.current = alternatives[0].transcript;
        }
        // Only words said close to the phone keep the take open.
        if (takePeak.current >= NEAR_MIN_PEAK && seg < takePeak.current * NEAR_RATIO) return;
        const { onHeard: _o, vocabulary: _v, ...parseOptions } = latest.current;
        const near = nearAlternatives(alternatives, wordLevels.current);
        const best = bestDictation(near.length ? near : alternatives, { ...parseOptions, now: new Date() });
        if (best && best.movement.amount !== null && best.movement.note) armSettle(SETTLE_MS);
        else if (continuous) armSettle(TRAIL_MS);
      }),
      mod.addListener('volumechange', (ev: SpeechEvents['volumechange']) => {
        // -2..10 from the recognizer; below 0 is silence.
        heardAudio.current = true;
        lastRaw.current = ev.value;
        segmentPeak.current = Math.max(segmentPeak.current, ev.value);
        takePeak.current = Math.max(takePeak.current, ev.value);
        setLevel(Math.max(0, Math.min(1, ev.value / 10)));
      }),
      mod.addListener('error', (ev: SpeechEvents['error']) => {
        if (!active.current || ev.error === 'aborted') return;
        // Permissions were checked before starting: a "not-allowed" here is the
        // module reporting any failure to start (audio engine, recognizer).
        // A "no-speech" within a moment of starting (no mic level yet) also
        // means the recognizer never listened: some tablets report it that way.
        const silent = ev.error === 'no-speech' || ev.error === 'speech-timeout';
        if (retryNextRung(silent)) return;
        clearTimers();
        active.current = false;
        setLevel(0);
        if (ev.error === 'no-speech' || ev.error === 'speech-timeout') setPhase('notHeard');
        else if (lastAlternatives.current.length) {
          deliver(lastAlternatives.current);
          setPhase(delivered.current ? 'idle' : 'notHeard');
        } else setPhase('failed');
      }),
      mod.addListener('end', () => {
        if (!active.current || retrying.current) return;
        if (!delivered.current && retryNextRung(true)) return;
        clearTimers();
        active.current = false;
        setLevel(0);
        // Stopped by hand before a final result: use what was heard so far.
        if (!delivered.current) deliver(lastAlternatives.current);
        setPhase(delivered.current ? 'idle' : 'notHeard');
      }),
    ];
    return () => {
      subs.forEach((s) => s.remove());
      clearTimers();
      if (active.current) mod.abort();
      active.current = false;
    };
  }, [deliver, retryNextRung, trackLevels, clearTimers, finishTake, armSettle, isContinuous]);

  const start = useCallback(async () => {
    const mod = speechModule();
    if (!mod || active.current) return;
    setPhase('starting');
    setTranscript('');
    setLevel(0);
    lastAlternatives.current = [];
    wordLevels.current = [];
    prevWords.current = [];
    segmentPeak.current = -2;
    takePeak.current = -2;
    lastRaw.current = -2;
    clearTimers();
    delivered.current = false;
    stopping.current = false;
    committed.current = '';
    try {
      const perm = await mod.requestPermissionsAsync();
      if (!perm.granted) {
        setPhase('denied');
        return;
      }
      const picked = await pickLocale(mod, language);
      const rungs = (['device', 'system', 'plain'] as Rung[]).filter(
        (r) => !failedRungs.has(r) && (r !== 'device' || picked.onDevice)
      );
      // Every way failed before: start over from the most basic one.
      if (!rungs.length) rungs.push('plain');
      const now = Date.now();
      take.current = { lang: picked.lang, rungs, startedAt: now, tappedAt: now, relistens: 0 };
      retrying.current = false;
      active.current = true;
      listen(picked.lang, rungs[0]);
    } catch {
      active.current = false;
      setPhase('failed');
    }
  }, [language, listen, clearTimers]);

  /** Done talking: finish with what was heard. */
  const stop = finishTake;

  /** Close without using anything. */
  const cancel = useCallback(() => {
    const mod = speechModule();
    active.current = false;
    delivered.current = true;
    clearTimers();
    if (mod) mod.abort();
    setPhase('idle');
    setLevel(0);
    setTranscript('');
  }, [clearTimers]);

  const dismiss = useCallback(() => setPhase('idle'), []);

  return { available, phase, transcript, level, start, stop, cancel, dismiss };
}
