import type { RawBankNotification } from '@/modules/rumi-bank-notifications';
import type { Account, Transaction } from '@/src/types/finance';
import {
  accountForSource,
  alreadyLogged,
  mergeCaptured,
  parseBankNotification,
  readAmount,
  type CapturedMovement,
} from '@/src/utils/bankCapture';

jest.mock('@/modules/rumi-bank-notifications', () => ({}));

const T0 = new Date('2026-12-20T15:32:00').getTime();

function raw(text: string, pkg = 'com.google.android.apps.messaging', title = '', postedAt = T0): RawBankNotification {
  return { id: `${pkg}:${text.length}:${postedAt}`, pkg, title, text, postedAt };
}

describe('readAmount', () => {
  it('reads Colombian and US formats', () => {
    expect(readAmount('45.000')).toBe(45000);
    expect(readAmount('1.250.000')).toBe(1250000);
    expect(readAmount('1.250.000,50')).toBe(1250000.5);
    expect(readAmount('20,000.50')).toBe(20000.5);
    expect(readAmount('1,250,000')).toBe(1250000);
    expect(readAmount('45,50')).toBe(45.5);
    expect(readAmount('20000')).toBe(20000);
  });
});

describe('parseBankNotification', () => {
  it('reads a Bancolombia card purchase', () => {
    const m = parseBankNotification(
      raw('Bancolombia le informa Compra por $45.000,00 en EXITO COLOMBIA 15:32. 20/12/2026 T.Deb *1234. Inquietudes al 6045109095')
    );
    expect(m).toMatchObject({ kind: 'expense', amount: 45000, merchant: 'Exito Colombia', source: 'Bancolombia', credit: false });
  });

  it('marks a credit card purchase', () => {
    const m = parseBankNotification(
      raw('Bancolombia: Compraste $120.000 en FALABELLA con tu T.Cred *9876, el 20/12/2026 a las 15:32.')
    );
    expect(m).toMatchObject({ kind: 'expense', amount: 120000, merchant: 'Falabella', credit: true });
  });

  it('reads a Nequi incoming transfer with the person first', () => {
    const m = parseBankNotification(raw('Juan Pérez te envió $20.000', 'com.nequi.MobileApp', 'Nequi'));
    expect(m).toMatchObject({ kind: 'income', amount: 20000, merchant: 'Juan Pérez', source: 'Nequi' });
  });

  it('reads an income with "de"', () => {
    const m = parseBankNotification(raw('Recibiste $1.500.000 de EMPRESA SAS en tu cuenta de ahorros *5678'));
    expect(m).toMatchObject({ kind: 'income', amount: 1500000, merchant: 'Empresa Sas' });
  });

  it('reads an outgoing transfer to a person', () => {
    const m = parseBankNotification(raw('Transferiste $50.000 a MARIA GOMEZ desde tu cuenta *1234 el 20/12/2026'));
    expect(m).toMatchObject({ kind: 'expense', amount: 50000, merchant: 'Maria Gomez' });
  });

  it('reads a Google Wallet tap', () => {
    const m = parseBankNotification(raw('$8.500 en Tostao Café', 'com.google.android.apps.walletnfcrel', 'Pagaste con Visa •••• 1234'));
    expect(m).toMatchObject({ kind: 'expense', amount: 8500, merchant: 'Tostao Café', source: 'Google Wallet' });
  });

  it('reads a payment without a store', () => {
    const m = parseBankNotification(raw('Pago exitoso por $35.900 desde Daviplata', 'com.davivienda.daviplataapp'));
    expect(m).toMatchObject({ kind: 'expense', amount: 35900, merchant: '', source: 'Daviplata' });
  });

  it('reads English notifications', () => {
    const m = parseBankNotification(raw('You spent $12.50 at Starbucks with your card ending 1234', 'com.chase.sig.android'));
    // COP rounds to whole pesos.
    expect(m).toMatchObject({ kind: 'expense', amount: 13, merchant: 'Starbucks' });
    const usd = parseBankNotification(raw('You spent $12.50 at Starbucks', 'x'), 'USD');
    expect(usd?.amount).toBe(12.5);
  });

  it('skips codes, declines, offers and balances', () => {
    expect(parseBankNotification(raw('Tu código de verificación para la compra de $45.000 es 123456'))).toBeNull();
    expect(parseBankNotification(raw('Bancolombia: tu compra por $45.000 en EXITO fue rechazada'))).toBeNull();
    expect(parseBankNotification(raw('Aprovecha 20% de descuento en compras desde $50.000'))).toBeNull();
    expect(parseBankNotification(raw('Tu saldo disponible es $350.000'))).toBeNull();
    expect(parseBankNotification(raw('Compra en EXITO'))).toBeNull();
  });
});

function cap(over: Partial<CapturedMovement>): CapturedMovement {
  return { id: 'a', kind: 'expense', amount: 1000, merchant: '', source: '', credit: false, postedAt: T0, text: '', ...over };
}

describe('mergeCaptured', () => {
  it('drops the same movement told twice and keeps the one naming the store', () => {
    const push = cap({ id: 'push', amount: 45000 });
    const sms = cap({ id: 'sms', amount: 45000, merchant: 'Exito', postedAt: T0 + 60_000 });
    const out = mergeCaptured([push], [sms], T0);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ id: 'push', merchant: 'Exito' });
  });

  it('keeps two equal amounts far apart, newest first, and drops old ones', () => {
    const a = cap({ id: 'a', amount: 5000 });
    const b = cap({ id: 'b', amount: 5000, postedAt: T0 + 3 * 60 * 60 * 1000 });
    const old = cap({ id: 'old', postedAt: T0 - 20 * 24 * 60 * 60 * 1000 });
    expect(mergeCaptured([old, a], [b], T0).map((m) => m.id)).toEqual(['b', 'a']);
  });
});

function tx(id: string, amount: number, at: number, type: Transaction['type'] = 'expense'): Transaction {
  return { id, type, amount, createdAt: new Date(at).toISOString() };
}

describe('alreadyLogged', () => {
  it('matches each logged movement to one proposal', () => {
    const a = cap({ id: 'a', amount: 5000 });
    const b = cap({ id: 'b', amount: 5000, postedAt: T0 + 60 * 60 * 1000 });
    const income = cap({ id: 'c', kind: 'income', amount: 5000 });
    const covered = alreadyLogged([a, b, income], [tx('t1', 5000, T0 + 1000)]);
    expect([...covered]).toEqual(['a']);
  });

  it('ignores movements days away', () => {
    expect(alreadyLogged([cap({ amount: 5000 })], [tx('t1', 5000, T0 - 3 * 24 * 60 * 60 * 1000)]).size).toBe(0);
  });
});

describe('accountForSource', () => {
  const accounts: Account[] = [
    { id: 'cash', nameKey: 'account.cash', type: 'cash', balance: 0 },
    { id: 'bank-nequi', nameKey: '', name: 'Nequi', type: 'wallet', balance: 0 },
    { id: 'bank-bancolombia', nameKey: '', name: 'Bancolombia ahorros', type: 'bank', balance: 0 },
  ];
  it('finds the account by name', () => {
    expect(accountForSource(accounts, 'Nequi')?.id).toBe('bank-nequi');
    expect(accountForSource(accounts, 'Bancolombia')?.id).toBe('bank-bancolombia');
    expect(accountForSource(accounts, 'Daviplata')).toBeUndefined();
    expect(accountForSource(accounts, '')).toBeUndefined();
  });
});
