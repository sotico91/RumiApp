/**
 * Rumi Pro, Android: movements read from bank and wallet notifications.
 *
 * The native listener (modules/rumi-bank-notifications) keeps every
 * notification that looks like a payment or a deposit. Here each text is read
 * ("Compraste $45.000 en EXITO con tu T.Deb *1234") into a proposed movement
 * that waits on Home until the person registers or discards it. Nothing is
 * saved without that tap. Pure functions, so they are tested without the phone.
 */
import type { RawBankNotification } from '@/modules/rumi-bank-notifications';
import type { Account, Transaction } from '@/src/types/finance';
import type { Currency } from '@/src/types/settings';

export type CapturedMovement = {
  /** Id of the notification it came from. */
  id: string;
  kind: 'expense' | 'income';
  amount: number;
  /** Store or person ("Exito Colombia", "Juan Perez"); '' when the text names none. */
  merchant: string;
  /** Bank or wallet that sent it ("Bancolombia", "Nequi"); '' when unknown. */
  source: string;
  /** Paid with a credit card. */
  credit: boolean;
  /** Epoch milliseconds the notification was posted. */
  postedAt: number;
  /** Original text, to show what Rumi read. */
  text: string;
};

/** Lowercase, no accents. */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

// ---------------------------------------------------------------------------
// What it is

/** Not a movement: codes, declined payments, offers, balance notices. */
const NOT_A_MOVEMENT =
  /\b(codigo|clave|otp|contrasena|token|verificacion|rechaz|no fue (aprobad|exitos)|no se pudo|declin|fallid|no exitos|aprovecha|oferta|descuento|promo|gana\b|sorteo|preaprobad|te prestamos|solicita tu|cashback disponible|declined|failed|verification code|offer)/;

/** Money coming in. Checked before spending ("recibiste un pago"). */
const INCOME =
  /\b(recibiste|recibio|te (envio|enviaron|llego|llegaron|transfirio|transfirieron|consignaron|abonaron|pagaron)|abono a tu|abonamos|consignacion (a|en) tu|ingreso a tu|you received|received|sent you|deposit(ed)?|got paid|was added to your)\b/;

/** Money going out. */
const EXPENSE =
  /\b(compra|compraste|pagaste|pago|pagos|retiro|retiraste|transferiste|enviaste|transferencia|debito|debitamos|cargo|cobro|purchase|paid|payment|you sent|withdrawal|spent|charged)\b/;

/** Paid with a credit card. */
const CREDIT = /(t\.? ?cred|tarjeta de credito|\btc\b|\bt\.c\.?|credit card|mastercard credito|visa credito)/;

/** Banks and wallets, by the app that posted it and by name in the text. */
const SOURCES: { label: string; pkgs: string[]; words: RegExp }[] = [
  { label: 'Bancolombia', pkgs: ['com.todo1.mobile', 'com.bancolombia.personas'], words: /bancolombia/ },
  { label: 'Nequi', pkgs: ['com.nequi.mobileapp', 'com.nequi.MobileApp'], words: /\bnequi\b/ },
  { label: 'Daviplata', pkgs: ['com.davivienda.daviplataapp'], words: /daviplata/ },
  { label: 'Davivienda', pkgs: ['com.davivienda.daviviendaapp', 'com.davivienda.app'], words: /davivienda/ },
  { label: 'Nu', pkgs: ['com.nu.production', 'com.nubank.colombia'], words: /\bnu ?(bank|colombia)?\b/ },
  { label: 'Banco de Bogotá', pkgs: ['com.bancodebogota.bancamovil'], words: /banco de bogota/ },
  { label: 'BBVA', pkgs: ['co.com.bbva.mb'], words: /\bbbva\b/ },
  { label: 'Banco de Occidente', pkgs: [], words: /banco de occidente/ },
  { label: 'Banco Popular', pkgs: [], words: /banco popular/ },
  { label: 'AV Villas', pkgs: [], words: /av ?villas/ },
  { label: 'Scotiabank Colpatria', pkgs: [], words: /colpatria|scotiabank/ },
  { label: 'Banco Caja Social', pkgs: [], words: /caja social/ },
  { label: 'Falabella', pkgs: [], words: /falabella/ },
  { label: 'Lulo Bank', pkgs: [], words: /lulo/ },
  { label: 'RappiPay', pkgs: [], words: /rappi ?pay|rappicard/ },
  { label: 'Movii', pkgs: [], words: /\bmovii\b/ },
  { label: 'Dale!', pkgs: [], words: /\bdale!/ },
  { label: 'Google Wallet', pkgs: ['com.google.android.apps.walletnfcrel'], words: /google (wallet|pay)/ },
];

function sourceOf(pkg: string, text: string): string {
  const lowPkg = pkg.toLowerCase();
  const byPkg = SOURCES.find((s) => s.pkgs.some((p) => p.toLowerCase() === lowPkg));
  if (byPkg) return byPkg.label;
  const folded = fold(text);
  return SOURCES.find((s) => s.words.test(folded))?.label ?? '';
}

// ---------------------------------------------------------------------------
// Amount

/** "$45.000", "$ 1.250.000,00", "COP 20,000.50", "45.000 pesos". */
const AMOUNT =
  /(?:\$|\bcop\b|\busd\b|us\$)\s*\$?\s*(\d[\d.,']*\d|\d)|(\d[\d.,']*\d|\d)\s*(?:cop|pesos)\b/gi;

/** "1.250.000,50" or "1,250,000.50" or "45.000" → number. */
export function readAmount(raw: string): number | null {
  const s = raw.replace(/'/g, '');
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  let value: string;
  if (lastDot >= 0 && lastComma >= 0) {
    // Both: the last one is the decimal mark.
    const dec = lastDot > lastComma ? '.' : ',';
    const thousands = dec === '.' ? ',' : '.';
    value = s.split(thousands).join('').replace(dec, '.');
  } else if (lastDot >= 0 || lastComma >= 0) {
    const sep = lastDot >= 0 ? '.' : ',';
    const parts = s.split(sep);
    const tail = parts[parts.length - 1];
    // "45.000" / "1,250,000": groups of three are thousands; "45,50" is cents.
    value =
      parts.length > 2 || tail.length === 3 ? parts.join('') : `${parts.slice(0, -1).join('')}.${tail}`;
  } else {
    value = s;
  }
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function firstAmount(text: string, currency: Currency): number | null {
  for (const m of text.matchAll(AMOUNT)) {
    const n = readAmount(m[1] ?? m[2] ?? '');
    if (n !== null) return currency === 'COP' ? Math.round(n) : Math.round(n * 100) / 100;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Store or person

/** Where a name ends: a time, a date, a card, a closing word. */
const NAME_END =
  /\s+(?:\d{1,2}:\d{2}|\d{1,2}\/\d{1,2}|el \d|el dia|a las|hoy|con (tu|la|su)|desde|por \$|por valor|t\.? ?(deb|cred)|tarjeta|cuenta|en tu|a tu|via|mediante|using|with your|on \d|at \d)\b|[.,;(\n]|\s\*|\s-\s|$/i;

function cutName(rest: string): string {
  const end = rest.search(NAME_END);
  const name = (end >= 0 ? rest.slice(0, end) : rest).trim();
  // A name is a few words, not a sentence; not a number.
  if (!name || name.length > 40 || /^\d/.test(name) || name.split(/\s+/).length > 6) return '';
  return name;
}

/** "EXITO COLOMBIA" → "Exito Colombia"; mixed case is left as written. */
function tidy(name: string): string {
  const clean = name.replace(/\s+/g, ' ').replace(/^[*\-:]+|[*\-:]+$/g, '').trim();
  if (clean !== clean.toUpperCase()) return clean;
  return clean.toLowerCase().replace(/(^|[\s/&-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

function nameAfter(text: string, words: RegExp): string {
  const m = words.exec(text);
  if (!m) return '';
  return cutName(text.slice(m.index + m[0].length));
}

function merchantOf(text: string, kind: CapturedMovement['kind']): string {
  if (kind === 'income') {
    // "Juan Perez te envio $20.000" (Nequi) puts the person first.
    const before = /^(.{2,40}?)\s+te (envi[oó]|transfiri[oó]|pag[oó])(?![\p{L}])/iu.exec(text);
    if (before && !/\d|\$/.test(before[1])) return tidy(before[1]);
    return tidy(nameAfter(text, /\s(?:de|from)\s+(?!tu\b|su\b|\$)/i));
  }
  // Transfers name the person after "a"; purchases name the store after "en".
  const to = /(transferiste|enviaste|transferencia|you sent|sent)\b/i.test(text)
    ? nameAfter(text, /\s(?:a|to)\s+(?!las?\b|tu\b|su\b|\$)/i)
    : '';
  if (to) return tidy(to);
  return tidy(nameAfter(text, /\s(?:en|at|in)\s+(?!tu\b|su\b|la cuenta|el\b|\$)/i));
}

// ---------------------------------------------------------------------------

/** Reads one notification; null when it is not a payment or a deposit. */
export function parseBankNotification(
  raw: RawBankNotification,
  currency: Currency = 'COP'
): CapturedMovement | null {
  const text = `${raw.title ? `${raw.title}. ` : ''}${raw.text}`.replace(/\s+/g, ' ').trim();
  const folded = fold(text);
  if (NOT_A_MOVEMENT.test(folded)) return null;
  const kind = INCOME.test(folded) ? 'income' : EXPENSE.test(folded) ? 'expense' : null;
  if (!kind) return null;
  // The amount is read from the body first: titles often repeat a balance.
  const amount = firstAmount(raw.text, currency) ?? firstAmount(text, currency);
  if (amount === null) return null;
  // Accents stay in the name ("Panadería"), so read it from the body as written.
  const merchant = merchantOf(raw.text.replace(/\s+/g, ' ').trim(), kind);
  return {
    id: raw.id,
    kind,
    amount,
    merchant: fold(merchant) === fold(sourceOf(raw.pkg, text)) ? '' : merchant,
    source: sourceOf(raw.pkg, text),
    credit: kind === 'expense' && CREDIT.test(folded),
    postedAt: raw.postedAt,
    text: raw.text,
  };
}

// ---------------------------------------------------------------------------
// The list waiting on Home

/** Proposals older than this are dropped: nobody remembers them anymore. */
export const CAPTURE_MAX_AGE_DAYS = 14;
/** At most this many wait at once. */
export const CAPTURE_MAX_PENDING = 30;
/** Same movement told twice (app push and SMS): same kind and amount this close. */
const SAME_MOVEMENT_MS = 15 * 60 * 1000;

function sameMovement(a: CapturedMovement, b: CapturedMovement): boolean {
  return a.kind === b.kind && a.amount === b.amount && Math.abs(a.postedAt - b.postedAt) < SAME_MOVEMENT_MS;
}

/** Adds what just arrived to what is waiting: no repeats, newest first, old ones dropped. */
export function mergeCaptured(
  pending: CapturedMovement[],
  incoming: CapturedMovement[],
  now: number
): CapturedMovement[] {
  const oldest = now - CAPTURE_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  const out = pending.filter((p) => p.postedAt >= oldest);
  for (const item of incoming) {
    if (item.postedAt < oldest) continue;
    const twin = out.findIndex((p) => p.id === item.id || sameMovement(p, item));
    if (twin >= 0) {
      // Keep the one that names the store.
      if (!out[twin].merchant && item.merchant) out[twin] = { ...item, id: out[twin].id };
      continue;
    }
    out.push(item);
  }
  return out.sort((a, b) => b.postedAt - a.postedAt).slice(0, CAPTURE_MAX_PENDING);
}

/** How close a logged movement's date must be to count as this notification. */
const LOGGED_WINDOW_MS = 36 * 60 * 60 * 1000;

/**
 * Proposals the person already logged by hand (or from this card): a movement
 * of the same kind and amount within a day and a half. Each logged movement
 * covers one proposal only, so two coffees of $5.000 stay two.
 */
export function alreadyLogged(pending: CapturedMovement[], transactions: Transaction[]): Set<string> {
  const used = new Set<string>();
  const covered = new Set<string>();
  for (const p of [...pending].sort((a, b) => a.postedAt - b.postedAt)) {
    const match = transactions.find((tx) => {
      if (used.has(tx.id) || tx.amount !== p.amount) return false;
      const fits = p.kind === 'income' ? tx.type === 'income' : tx.type === 'expense' || tx.type === 'debt_payment';
      if (!fits) return false;
      return Math.abs(new Date(tx.createdAt).getTime() - p.postedAt) <= LOGGED_WINDOW_MS;
    });
    if (match) {
      used.add(match.id);
      covered.add(p.id);
    }
  }
  return covered;
}

/** The person's account for the bank or wallet that sent it, by name. */
export function accountForSource(accounts: Account[], source: string): Account | undefined {
  if (!source) return undefined;
  const key = fold(source).replace(/[^a-z0-9]/g, '');
  if (!key) return undefined;
  return accounts.find((a) => {
    if (a.type === 'credit' || a.type === 'investment') return false;
    const name = fold(a.name ?? '').replace(/[^a-z0-9]/g, '');
    return !!name && (name.includes(key) || key.includes(name));
  });
}
