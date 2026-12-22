import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import {
  bankNotificationsSupported,
  hasNotificationAccess,
  openNotificationAccess,
  setNotificationCapture,
  takeCapturedNotifications,
} from '@/modules/rumi-bank-notifications';
import { useFinance } from '@/src/hooks/useFinance';
import { usePro } from '@/src/hooks/usePro';
import { useSettings } from '@/src/hooks/useSettings';
import {
  alreadyLogged,
  mergeCaptured,
  parseBankNotification,
  type CapturedMovement,
} from '@/src/utils/bankCapture';

const STORAGE_KEY = 'rumi.bankCapture.v1';

type Stored = { on?: boolean; pending?: CapturedMovement[] };

type BankCaptureValue = {
  /** Android build with the listener: the option exists at all. */
  supported: boolean;
  /** The person turned it on in Rumi. */
  on: boolean;
  /** Android notification access is granted. */
  access: boolean;
  /** Proposals waiting on Home (Pro only; already logged ones left out). */
  pending: CapturedMovement[];
  setOn: (on: boolean) => void;
  /** Opens Android's notification access screen. */
  openAccess: () => void;
  /** Takes it off the list (registered or discarded). */
  remove: (id: string) => void;
};

const BankCaptureContext = createContext<BankCaptureValue | null>(null);

/**
 * Rumi Pro on Android: payments and deposits read from bank and wallet
 * notifications wait here until the person registers or discards them.
 * Reads the native queue when Rumi opens or comes back to the front.
 */
export function BankCaptureProvider({ children }: { children: ReactNode }) {
  const supported = useMemo(bankNotificationsSupported, []);
  const { isPro } = usePro();
  const { transactions } = useFinance();
  const { settings } = useSettings();
  const [loaded, setLoaded] = useState(false);
  const [on, setOnState] = useState(false);
  const [access, setAccess] = useState(false);
  const [stored, setStored] = useState<CapturedMovement[]>([]);
  const state = useRef<Stored>({});

  const persist = useCallback((next: Stored) => {
    state.current = next;
    void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!supported) return;
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        const parsed: Stored = raw ? JSON.parse(raw) : {};
        state.current = parsed;
        setOnState(parsed.on === true);
        setStored(Array.isArray(parsed.pending) ? parsed.pending : []);
      } catch {
        // A damaged value only loses the waiting list.
      } finally {
        setLoaded(true);
      }
    })();
  }, [supported]);

  const active = supported && loaded && on && isPro;

  const refresh = useCallback(() => {
    if (!supported) return;
    const granted = hasNotificationAccess();
    setAccess(granted);
    setNotificationCapture(active && granted);
    if (!active) return;
    const incoming = takeCapturedNotifications()
      .map((n) => parseBankNotification(n, settings.currency))
      .filter((m): m is CapturedMovement => m !== null);
    if (incoming.length === 0 && (state.current.pending ?? []).length === 0) return;
    const next = mergeCaptured(state.current.pending ?? [], incoming, Date.now());
    setStored(next);
    persist({ ...state.current, pending: next });
  }, [supported, active, settings.currency, persist]);

  useEffect(() => {
    if (!supported || !loaded) return;
    refresh();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [supported, loaded, refresh]);

  // Logged by hand (or from the card): off the list for good.
  const covered = useMemo(() => alreadyLogged(stored, transactions), [stored, transactions]);
  useEffect(() => {
    if (covered.size === 0) return;
    const next = stored.filter((p) => !covered.has(p.id));
    setStored(next);
    persist({ ...state.current, pending: next });
  }, [covered, stored, persist]);

  const setOn = useCallback(
    (next: boolean) => {
      setOnState(next);
      // Turned off: what was waiting goes too.
      if (!next) setStored([]);
      persist({ on: next, pending: next ? state.current.pending ?? [] : [] });
      setNotificationCapture(next && isPro && hasNotificationAccess());
    },
    [isPro, persist]
  );

  const remove = useCallback(
    (id: string) => {
      const next = (state.current.pending ?? []).filter((p) => p.id !== id);
      setStored(next);
      persist({ ...state.current, pending: next });
    },
    [persist]
  );

  const openAccess = useCallback(() => {
    openNotificationAccess();
  }, []);

  const pending = useMemo(
    () => (active ? stored.filter((p) => !covered.has(p.id)) : []),
    [active, stored, covered]
  );

  const value = useMemo<BankCaptureValue>(
    () => ({ supported, on, access, pending, setOn, openAccess, remove }),
    [supported, on, access, pending, setOn, openAccess, remove]
  );

  return <BankCaptureContext.Provider value={value}>{children}</BankCaptureContext.Provider>;
}

export function useBankCapture(): BankCaptureValue {
  const ctx = useContext(BankCaptureContext);
  if (!ctx) throw new Error('useBankCapture must be used within BankCaptureProvider');
  return ctx;
}
