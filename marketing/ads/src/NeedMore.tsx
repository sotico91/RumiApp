import type { ReactNode } from 'react';
import { AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { brand, fonts } from './brand';
import { AppCard, AppClip, big, BigCount, body, card, Chat, cop, End, f, GREEN, LimitBar, Push, Shell, timeline, Truth, voiceOf } from './NeedEn';
import { cream, dark, RumiEnters, usePop } from './PlataVideo';

// The December 2026 batch of need reels (male narrator, Brian in English and Gonzalo in Spanish):
// three of the best Spanish topics told in English for the first time (moving money, dictating,
// the spreadsheet) and "Can I afford…?" episodes for the season (flying home, money for family)
// in both languages. Lines: src/need-en-lines.ts and src/need-es-lines.ts. Rumi's cards copy the
// app's text (translations.ts); amounts on screen and in the lines agree.

const usd = (n: number) => `$${Math.max(0, Math.round(n)).toLocaleString('en-US')}`;
const sumOf = (items: Item[], n: number) => items.slice(0, n).reduce((s, x) => s + (x.amount ?? 0), 0);

/** A big emoji and two lines: the hook, or a beat in the problem. */
function Hook({ icon, a, b, bAt = 1.4, bg = cream }: { icon: string; a: string; b: string; bAt?: number; bg?: string }) {
  const p = usePop(0.1, 9);
  const q = usePop(bAt, 12);
  const onDark = bg === dark;
  return (
    <AbsoluteFill style={{ background: bg, alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 80px' }}>
      <div style={{ fontSize: 220, transform: `scale(${0.6 + p * 0.4})` }}>{icon}</div>
      <div style={{ ...big, fontSize: 112, color: onDark ? brand.cream : brand.ink, marginTop: 20, lineHeight: 1.1 }}>{a}</div>
      <div style={{ ...big, fontSize: 96, color: onDark ? brand.gold : brand.coral, marginTop: 26, lineHeight: 1.1, opacity: q, transform: `translateY(${(1 - q) * 30}px)` }}>{b}</div>
    </AbsoluteFill>
  );
}

type Item = { icon: string; name: string; amount?: number };

/** Items popping in one per sentence of the episode's drip line, with the running total on top. */
function Pile({ id, kicker, items, money = usd, extra }: { id: string; kicker: string; items: Item[]; money?: (n: number) => string; extra?: (shown: number, t: number) => ReactNode }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const at = voiceOf(id).dripAt;
  const shown = Math.min(items.length, at.filter((x) => t >= x).length);
  const priced = items.some((x) => x.amount !== undefined);
  const total = money(sumOf(items, shown));
  return (
    <AbsoluteFill style={{ background: cream, alignItems: 'center' }}>
      <div style={{ ...body, fontSize: 48, color: brand.petrol700, marginTop: 150, letterSpacing: 3, textTransform: 'uppercase' }}>{kicker}</div>
      {priced ? <div style={{ ...big, fontSize: total.length > 8 ? 140 : 170, color: brand.coral, fontVariantNumeric: 'tabular-nums' }}>{total}</div> : null}
      <div style={{ position: 'absolute', top: priced ? 560 : 330, left: 80, right: 80 }}>
        {items.slice(0, shown).map((s, i) => {
          const enter = spring({ frame: f(t - at[i]), fps, config: { damping: 13 }, durationInFrames: 14 });
          return (
            <div key={i} style={{ ...card, display: 'flex', alignItems: 'center', gap: 26, height: 160, marginBottom: 26, padding: '0 40px', opacity: Math.min(1, enter * 1.5), transform: `translateX(${(1 - enter) * 300}px)` }}>
              <div style={{ fontSize: 80 }}>{s.icon}</div>
              <div style={{ flex: 1, ...body, fontSize: 50, color: brand.ink }}>{s.name}</div>
              {s.amount !== undefined ? <div style={{ ...big, fontSize: 56, color: brand.coral }}>{money(s.amount)}</div> : null}
            </div>
          );
        })}
        {extra?.(shown, t)}
      </div>
      {at.map((x, i) => (
        <Sequence key={i} from={f(x)} durationInFrames={f(0.6)}>
          <Audio src={staticFile('sfx/pop.mp3')} volume={0.35} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}

const row = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 0', borderTop: '2px solid #EEE6DE' } as const;

/* ---------- "Where is my money, actually?" (transfer-en) ---------- */

const POCKETS: Item[] = [
  { icon: '🏦', name: 'Checking', amount: 1820 },
  { icon: '🐷', name: 'Savings', amount: 2400 },
  { icon: '📱', name: 'Venmo', amount: 140 },
  { icon: '💵', name: 'Cash', amount: 60 },
];

/** Another app logs the move to savings as a spend: this month's spending jumps. */
function CountedAsSpend() {
  const frame = useCurrentFrame();
  const n = interpolate(frame, [f(1.6), f(2.4)], [1240, 1340], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const stamp = usePop(1.5, 9);
  return (
    <AbsoluteFill style={{ background: cream, alignItems: 'center' }}>
      <div style={{ ...body, fontSize: 48, color: brand.petrol700, marginTop: 200, letterSpacing: 3, textTransform: 'uppercase' }}>Spent this month</div>
      <div style={{ ...big, fontSize: 170, color: brand.coral, fontVariantNumeric: 'tabular-nums' }}>{usd(n)}</div>
      <div style={{ ...card, width: 900, marginTop: 80, padding: '40px 46px', position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
          <div style={{ fontSize: 76 }}>🐷</div>
          <div style={{ flex: 1, ...body, fontSize: 50, color: brand.ink }}>To Savings</div>
          <div style={{ ...big, fontSize: 60, color: brand.coral }}>-$100</div>
        </div>
        <div style={{ position: 'absolute', right: 30, bottom: -70, ...big, fontSize: 52, color: '#FFFFFF', background: brand.coral, borderRadius: 18, padding: '12px 26px', transform: `rotate(-6deg) scale(${stamp})` }}>
          Counted as spending ❌
        </div>
      </div>
    </AbsoluteFill>
  );
}

/** The move form: from, to, amount; neither a spend nor income. */
function MoveCard() {
  const p = usePop(1.4, 12);
  const chip = { ...body, fontSize: 36, color: GREEN, background: '#E3F2EA', borderRadius: 999, padding: '12px 26px' } as const;
  return (
    <AppCard title="Move" sub="between your accounts">
      <div style={{ ...card, padding: '40px 46px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 90 }}>🏦</div>
            <div style={{ ...body, fontSize: 42, color: brand.ink }}>Checking</div>
          </div>
          <div style={{ ...big, fontSize: 90, color: brand.coral }}>→</div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 90 }}>🐷</div>
            <div style={{ ...body, fontSize: 42, color: brand.ink }}>Savings</div>
          </div>
        </div>
        <div style={{ ...big, fontSize: 110, color: brand.ink, textAlign: 'center', marginTop: 20 }}>$100</div>
        <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginTop: 20, opacity: p }}>
          <div style={chip}>✓ Not a spend</div>
          <div style={chip}>✓ Not income</div>
        </div>
      </div>
    </AppCard>
  );
}

/** Home's "Where it is": every account and the same total. */
function WhereItIs() {
  const rows = [
    { icon: '🏦', name: 'Checking', v: 1720 },
    { icon: '🐷', name: 'Savings', v: 2500 },
    { icon: '📱', name: 'Venmo', v: 140 },
    { icon: '💵', name: 'Cash', v: 60 },
  ];
  return (
    <AppCard title="Where it is" sub="every dollar, every account">
      <div style={{ ...card, padding: '36px 46px 20px' }}>
        <div style={{ fontFamily: fonts.body, fontSize: 38, color: '#5B6B73' }}>Total available</div>
        <div style={{ ...big, fontSize: 96, color: brand.ink, marginBottom: 14 }}>$4,420</div>
        {rows.map((r) => (
          <div key={r.name} style={row}>
            <div style={{ ...body, fontSize: 44, color: brand.ink }}>
              {r.icon} {r.name}
            </div>
            <div style={{ ...big, fontSize: 50, color: brand.ink }}>{usd(r.v)}</div>
          </div>
        ))}
      </div>
    </AppCard>
  );
}

export function TransferEn() {
  const id = 'transfer-en';
  return (
    <Shell
      id={id}
      rumiAt={5}
      scenes={[
        <Hook icon="💸" a="You have money." b="But where is it? 🤔" />,
        <Pile id={id} kicker="Your money is in…" items={POCKETS} />,
        <CountedAsSpend />,
        <Hook icon="🤨" a="Now the numbers are wrong…" b="so you stop trusting them" bAt={1.2} />,
        <Truth a="Moving money isn’t spending." b="Your app should know that." />,
        <RumiEnters voice={`voice/${id}/6.mp3`} text={['I know the', 'difference!']} />,
        <MoveCard />,
        <WhereItIs />,
        <Chat
          q="Which account can pay $1,450?"
          a={
            <>
              You usually pay from Checking. These cover $1,450: <b>Checking ($1,720)</b>, Savings ($2,500).
            </>
          }
        />,
        <End id={id} tagline="Know where every dollar is." />,
      ]}
    />
  );
}
export const transferEnFrames = timeline('transfer-en', 5).frames;

/* ---------- "Gave up on your budget app?" (voice-en) ---------- */

const CHORES: Item[] = [
  { icon: '⌨️', name: 'Type the amount' },
  { icon: '🗂️', name: 'Pick a category' },
  { icon: '🏦', name: 'Choose the account' },
];

function EverySingleTime() {
  const id = 'voice-en';
  return (
    <Pile
      id={id}
      kicker="Every spend, by hand"
      items={CHORES}
      extra={(_, t) => {
        const at = voiceOf(id).dripAt.slice(3);
        const words = ['Every.', 'Single.', 'Time.'].filter((_, i) => t >= (at[i] ?? 99));
        return <div style={{ ...big, fontSize: 104, color: brand.coral, textAlign: 'center', marginTop: 50 }}>{words.join(' ')}</div>;
      }}
    />
  );
}

/** A week of the habit: three days logged, then nothing. */
function Quit() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const b = usePop(2.2, 12);
  return (
    <AbsoluteFill style={{ background: cream, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 210px)', gap: 26 }}>
        {days.map((d, i) => {
          const p = spring({ frame: frame - f(0.2 + i * 0.22), fps, config: { damping: 13 }, durationInFrames: 14 });
          const done = i < 3;
          return (
            <div key={d} style={{ ...card, height: 210, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: p, transform: `scale(${0.8 + p * 0.2})`, background: done ? '#E3F2EA' : '#FFFFFF' }}>
              <div style={{ ...body, fontSize: 38, color: brand.petrol700 }}>{d}</div>
              <div style={{ fontSize: 80, color: done ? GREEN : '#C9BFB6' }}>{done ? '✓' : '—'}</div>
            </div>
          );
        })}
      </div>
      <div style={{ ...big, fontSize: 90, color: brand.coral, marginTop: 70, opacity: b, textAlign: 'center' }}>Day 4: you stop 😮‍💨</div>
    </AbsoluteFill>
  );
}

/** The dictation sheet (voice.mic / voice.listening / voice.heard). */
function MicCard() {
  const frame = useCurrentFrame();
  const heard = frame >= f(1.8);
  const pulse = 1 + 0.08 * Math.sin(frame / 4);
  const p = usePop(1.8, 12);
  return (
    <AppCard title="Tell Rumi" sub="tap the mic and say it">
      <div style={{ ...card, padding: '50px 46px', textAlign: 'center' }}>
        <div style={{ width: 200, height: 200, borderRadius: 100, background: brand.coral, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 100, transform: `scale(${heard ? 1 : pulse})` }}>🎙️</div>
        <div style={{ ...body, fontSize: 46, color: brand.petrol700, marginTop: 30 }}>{heard ? '' : 'Listening…'}</div>
        {heard ? <div style={{ fontFamily: fonts.body, fontSize: 46, color: brand.ink, opacity: p, lineHeight: 1.3 }}>I heard: “20 dollars on lunch, cash”</div> : null}
      </div>
    </AppCard>
  );
}

/** The spend form filled from the dictation. */
function Filled() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fields = [
    { label: 'Amount', value: '$20.00', at: 0.4 },
    { label: 'Category', value: '🍔 Food', at: 1.0 },
    { label: 'Account', value: '💵 Cash', at: 1.6 },
    { label: 'Date', value: 'Today', at: 2.2 },
  ];
  return (
    <AppCard title="Filled in" sub="you just check it" delay={0.1}>
      <div style={{ ...card, padding: '10px 46px 30px' }}>
        {fields.map((x) => {
          const p = spring({ frame: frame - f(x.at), fps, config: { damping: 14 }, durationInFrames: 14 });
          return (
            <div key={x.label} style={{ ...row, borderTop: x.at === 0.4 ? 'none' : row.borderTop, opacity: Math.min(1, p * 1.5) }}>
              <div style={{ fontFamily: fonts.body, fontSize: 40, color: '#5B6B73' }}>{x.label}</div>
              <div style={{ ...big, fontSize: 58, color: brand.ink }}>
                {x.value} <span style={{ color: GREEN }}>✓</span>
              </div>
            </div>
          );
        })}
      </div>
    </AppCard>
  );
}

/** Other things to say (voice.example). */
function SayMore() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const says = [
    { q: '“I got paid my salary”', kind: 'Income', at: 0.3 },
    { q: '“Moved 100 to savings”', kind: 'Move', at: 1.3 },
  ];
  return (
    <AppCard title="Say it all" sub="spends, pay, moves" delay={0}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 34 }}>
        {says.map((s) => {
          const p = spring({ frame: frame - f(s.at), fps, config: { damping: 14 }, durationInFrames: 14 });
          return (
            <div key={s.q} style={{ ...card, padding: '34px 40px', opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>
              <div style={{ fontFamily: fonts.body, fontSize: 46, color: brand.ink }}>🎙️ {s.q}</div>
              <div style={{ ...body, fontSize: 40, color: GREEN, marginTop: 12 }}>✓ {s.kind} logged</div>
            </div>
          );
        })}
      </div>
    </AppCard>
  );
}

export function VoiceEn() {
  const id = 'voice-en';
  return (
    <Shell
      id={id}
      rumiAt={4}
      scenes={[
        <Hook icon="📲" a="You got a budget app." b="It lasted 3 days." bAt={1.6} />,
        <EverySingleTime />,
        <Quit />,
        <Truth a="Budgeting doesn’t fail." b="Logging does." />,
        <RumiEnters voice={`voice/${id}/5.mp3`} text={['Just', 'tell me!']} />,
        <MicCard />,
        <Filled />,
        <SayMore />,
        <End id={id} tagline="Just say what you spent." />,
      ]}
    />
  );
}
export const voiceEnFrames = timeline('voice-en', 4).frames;

/* ---------- "Still budgeting in a spreadsheet?" (sheet-en) ---------- */

const SHEET_CHORES: Item[] = [
  { icon: '🧾', name: 'Find the receipt' },
  { icon: '🔎', name: 'Find the row' },
  { icon: '🧮', name: 'Fix the formula' },
  { icon: '😩', name: 'Fix it again' },
];

function Hours() {
  const frame = useCurrentFrame();
  const n = Math.round(interpolate(frame, [f(1.4), f(2.8)], [1, 52], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const b = usePop(2.8, 12);
  return (
    <AbsoluteFill style={{ background: dark, alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div style={{ ...body, fontSize: 56, color: brand.gold, letterSpacing: 3, textTransform: 'uppercase' }}>Every Sunday night</div>
      <div style={{ ...big, fontSize: 220, color: '#FF6B4A', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15 }}>{n} h</div>
      <div style={{ ...big, fontSize: 80, color: brand.cream, marginTop: 20, opacity: b }}>a year, just typing ⌨️</div>
    </AbsoluteFill>
  );
}

/** Settings → Export to Excel (excel.row / excel.rowHintPro) and the file it makes. */
function ExcelCard() {
  const p = usePop(1.6, 14);
  const cell = { fontFamily: fonts.body, fontSize: 32, color: brand.ink, padding: '12px 10px', borderBottom: '2px solid #E4EDE8', textAlign: 'right' as const };
  const rows = [
    ['Jan', '$3,200', '$2,710', '$490'],
    ['Feb', '$3,200', '$2,940', '$260'],
    ['Mar', '$3,350', '$2,880', '$470'],
  ];
  return (
    <AppCard title="Export" sub="to Excel, whenever you want">
      <div style={{ ...card, padding: '34px 40px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ ...body, fontSize: 44, color: brand.ink }}>📊 Export to Excel (by year)</div>
        </div>
        <div style={{ fontFamily: fonts.body, fontSize: 34, color: '#5B6B73', marginTop: 8 }}>Rumi Pro · a summary sheet and one sheet per month.</div>
      </div>
      <div style={{ ...card, marginTop: 34, padding: '24px 30px', opacity: p, transform: `translateY(${(1 - p) * 40}px)` }}>
        <div style={{ ...body, fontSize: 36, color: GREEN, marginBottom: 10 }}>Rumi · 2027</div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['Month', 'Income', 'Money out', 'Balance'].map((h) => (
                <th key={h} style={{ ...cell, ...body, fontSize: 30, color: '#FFFFFF', background: GREEN, textAlign: h === 'Month' ? 'left' : 'right' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]}>
                {r.map((c, i) => (
                  <td key={i} style={{ ...cell, textAlign: i === 0 ? 'left' : 'right' }}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          {['Summary', 'Jan', 'Feb', 'Mar', '…'].map((t, i) => (
            <div key={t} style={{ ...body, fontSize: 28, padding: '8px 18px', borderRadius: 10, background: i === 0 ? GREEN : '#EFE7DF', color: i === 0 ? '#FFFFFF' : brand.ink }}>{t}</div>
          ))}
        </div>
      </div>
    </AppCard>
  );
}

export function SheetEn() {
  const id = 'sheet-en';
  return (
    <Shell
      id={id}
      rumiAt={4}
      scenes={[
        <Hook icon="📊" a="Still budgeting" b="in a spreadsheet?" bAt={0.9} />,
        <Pile id={id} kicker="Every Sunday" items={SHEET_CHORES} />,
        <Hours />,
        <Truth a="You don’t need a spreadsheet." b="You need the numbers." />,
        <RumiEnters voice={`voice/${id}/5.mp3`} text={['I’ll make the', 'spreadsheet!']} />,
        <AppClip title="Log" sub="a spend in seconds" src="2-add" from={16.5} rate={3.2} />,
        <AppClip title="See" sub="every month, by category" src="3-mosaic" from={33} rate={1.6} />,
        <ExcelCard />,
        <End id={id} tagline="Your budget, without the spreadsheet." />,
      ]}
    />
  );
}
export const sheetEnFrames = timeline('sheet-en', 4).frames;

/* ---------- "Can I afford to fly home for Christmas?" (home-en) ---------- */

const TRIP: Item[] = [
  { icon: '✈️', name: 'Flight', amount: 450 },
  { icon: '🎁', name: 'Gifts', amount: 200 },
  { icon: '🍗', name: 'Christmas dinner', amount: 80 },
];

function TripLimits() {
  return (
    <AppCard title="Limits" sub="so the trip stays on budget">
      <div style={{ ...card, padding: '30px 46px 44px' }}>
        <LimitBar name="✈️ Travel" spent={450} limit={500} delay={0.6} />
        <LimitBar name="🎁 Gifts" spent={120} limit={200} delay={0.9} />
        <LimitBar name="🍝 Going out" spent={30} limit={100} delay={1.2} />
      </div>
    </AppCard>
  );
}

export function HomeEn() {
  const id = 'home-en';
  return (
    <Shell
      id={id}
      rumiAt={4}
      scenes={[
        <Hook icon="✈️" a="Can I afford" b="to fly home for Christmas? 🎄" bAt={0.6} />,
        <Pile id={id} kicker="Going home" items={TRIP} />,
        <BigCount kicker="The trip" to={730} at={[0.3, 1.5]} under="Rent due January 1 🏠" underAt={2.2} bg={dark} tone="#FF6B4A" />,
        <Truth a="Going home should feel good." b="Not like a gamble." />,
        <RumiEnters voice={`voice/${id}/5.mp3`} text={['Ask', 'me!']} />,
        <Chat
          q="Can I afford $730?"
          a={
            <>
              You have <b>$900</b> free for the rest of the month (bills still to come already taken out); after $730, <b style={{ color: GREEN }}>$170</b> would be left.
            </>
          }
        />,
        <TripLimits />,
        <End id={id} tagline="Go home. Come back calm." />,
      ]}
    />
  );
}
export const homeEnFrames = timeline('home-en', 4).frames;

/* ---------- "Sending money home?" (family-en) ---------- */

const MONTH: Item[] = [
  { icon: '🏠', name: 'Rent', amount: 1450 },
  { icon: '📱', name: 'Phone', amount: 65 },
  { icon: '🛒', name: 'Groceries', amount: 420 },
  { icon: '❤️', name: 'For my family', amount: 300 },
];

export function FamilyEn() {
  const id = 'family-en';
  return (
    <Shell
      id={id}
      rumiAt={4}
      scenes={[
        <Hook icon="❤️" a="Sending money home" b="every month?" bAt={1.2} />,
        <Pile id={id} kicker="This month" items={MONTH} />,
        <Hook icon="🤞" a="Send it first…" b="and hope the rest is enough" bAt={1} bg={dark} />,
        <Truth a="Helping your family is a promise." b="It needs a plan." />,
        <RumiEnters voice={`voice/${id}/5.mp3`} text={['Let’s', 'plan it!']} />,
        <Chat
          q="Can I afford $300?"
          a={
            <>
              You have <b>$520</b> free for the rest of the month (bills still to come already taken out); after $300, <b style={{ color: GREEN }}>$220</b> would be left.
            </>
          }
        />,
        <Push title="Every month" sub="with the usual amount" head="Rumi reminder" text="Already paid Family? Usually $300. Tap to log it." />,
        <Hook icon="🫶" a="Take care of them." b="And of you." bAt={0.8} />,
        <End id={id} tagline="Take care of them. And you." />,
      ]}
    />
  );
}
export const familyEnFrames = timeline('family-en', 4).frames;

/* ---------- "¿Me alcanza para viajar a la tierra?" (tierra-es) ---------- */

const VIAJE: Item[] = [
  { icon: '🚌', name: 'Pasajes', amount: 680000 },
  { icon: '🎁', name: 'Regalos', amount: 350000 },
  { icon: '🛒', name: 'Mercado de la novena', amount: 120000 },
];

function TopesViaje() {
  return (
    <AppCard title="Topes" sub="para que el viaje no se pase">
      <div style={{ ...card, padding: '30px 46px 44px' }}>
        <LimitBar name="✈️ Viajes" spent={680000} limit={800000} delay={0.6} />
        <LimitBar name="🎁 Regalos" spent={280000} limit={400000} delay={0.9} />
        <LimitBar name="🎉 Salidas" spent={90000} limit={200000} delay={1.2} />
      </div>
    </AppCard>
  );
}

export function TierraEs() {
  const id = 'tierra-es';
  return (
    <Shell
      id={id}
      rumiAt={4}
      scenes={[
        <Hook icon="🚌" a="¿Me alcanza para viajar" b="a la tierra en diciembre? 🎄" bAt={0.7} />,
        <Pile id={id} kicker="Ir a la casa" items={VIAJE} money={cop} />,
        <BigCount kicker="El viaje" to={1150000} at={[0.3, 2]} under="Arriendo: 1.º de enero 🏠" underAt={2.6} bg={dark} tone="#FF6B4A" />,
        <Truth a="Ir a la casa tiene que sentirse bien." b="No como una apuesta." />,
        <RumiEnters voice={`voice/${id}/5.mp3`} text={['¡Pregúntame!', '👋']} />,
        <Chat
          q="¿Me alcanza para 1.150.000?"
          a={
            <>
              Tienes <b>$1.400.000</b> libres para el resto del mes (ya descontando las cuentas que vienen); después de $1.150.000 quedarían <b style={{ color: GREEN }}>$250.000</b>.
            </>
          }
        />,
        <TopesViaje />,
        <End id={id} tagline="Viaja tranquilo. Vuelve tranquilo." />,
      ]}
    />
  );
}
export const tierraEsFrames = timeline('tierra-es', 4).frames;

/* ---------- "Mandarle plata a la mamá" (mama-es) ---------- */

const MES: Item[] = [
  { icon: '🏠', name: 'Arriendo', amount: 1200000 },
  { icon: '💡', name: 'Servicios', amount: 230000 },
  { icon: '🛒', name: 'Mercado', amount: 600000 },
  { icon: '❤️', name: 'Para mi mamá', amount: 300000 },
];

export function MamaEs() {
  const id = 'mama-es';
  return (
    <Shell
      id={id}
      rumiAt={4}
      scenes={[
        <Hook icon="❤️" a="¿Le mandas plata" b="a tu mamá cada mes?" bAt={1.2} />,
        <Pile id={id} kicker="Este mes" items={MES} money={cop} />,
        <Hook icon="🤞" a="Se la mandas primero…" b="y rezas para que el resto alcance" bAt={1} bg={dark} />,
        <Truth a="Ayudar a la familia es una promesa." b="Necesita un plan." />,
        <RumiEnters voice={`voice/${id}/5.mp3`} text={['¡Hagamos', 'un plan!']} />,
        <Chat
          q="¿Me alcanza para 300 mil?"
          a={
            <>
              Tienes <b>$520.000</b> libres para el resto del mes (ya descontando las cuentas que vienen); después de $300.000 quedarían <b style={{ color: GREEN }}>$220.000</b>.
            </>
          }
        />,
        <Push title="Cada mes" sub="con lo que sueles mandar" head="Recordatorio Rumi" text="¿Ya pagaste Giro a mamá? Suele ser $300.000. Toca para registrarlo." />,
        <Hook icon="🫶" a="Para que la cuides a ella," b="y te cuides tú." bAt={0.9} />,
        <End id={id} tagline="Cuídala a ella. Y a ti." />,
      ]}
    />
  );
}
export const mamaEsFrames = timeline('mama-es', 4).frames;
