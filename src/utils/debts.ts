import type { Account, Debt, DebtKind, RevolvingProduct, Transaction } from '@/src/types/finance';
import { roundMoney } from '@/src/utils/money';

/** Treat remaining balances at or below this as paid off. */
export const SETTLED_EPS = 0.01;

const DEBT_PAY_PREFIX = 'debt:';

export function payAccountIdForDebt(debtId: string): string {
  return `${DEBT_PAY_PREFIX}${debtId}`;
}

export function isDebtPayAccountId(id: string | undefined): boolean {
  return Boolean(id?.startsWith(DEBT_PAY_PREFIX));
}

export function debtIdFromPayAccountId(id: string | undefined): string | undefined {
  if (!id?.startsWith(DEBT_PAY_PREFIX)) return undefined;
  return id.slice(DEBT_PAY_PREFIX.length) || undefined;
}

export function isSettledBalance(balance: number): boolean {
  return !(balance > SETTLED_EPS);
}

export function isOpenDebt(debt: Pick<Debt, 'closedAt'>): boolean {
  return !debt.closedAt;
}

export function openDebts<T extends Pick<Debt, 'closedAt'>>(list: T[]): T[] {
  return list.filter(isOpenDebt);
}

export function closedDebts<T extends Pick<Debt, 'closedAt'>>(list: T[]): T[] {
  return list.filter((d) => Boolean(d.closedAt));
}

/** How long a settled debt stays listed in Activity. */
export const SETTLED_VISIBLE_MONTHS = 2;

/** Debts closed within the last SETTLED_VISIBLE_MONTHS months, newest first. */
export function recentlyClosedDebts<T extends Pick<Debt, 'closedAt'>>(
  list: T[],
  now: Date = new Date()
): T[] {
  const cutoff = new Date(now);
  cutoff.setMonth(cutoff.getMonth() - SETTLED_VISIBLE_MONTHS);
  return closedDebts(list)
    .filter((d) => {
      const at = new Date(d.closedAt as string);
      return Number.isNaN(at.getTime()) || at >= cutoff;
    })
    .sort((a, b) => (b.closedAt ?? '').localeCompare(a.closedAt ?? ''));
}

/** Amount to suggest when logging a payment: cuota, or remaining if this is the last one. */
export function suggestedDebtPayAmount(debt: Pick<Debt, 'balance' | 'installment'>): number {
  const remaining = Math.max(0, debt.balance || 0);
  if (!(remaining > 0)) return 0;
  if (debt.installment > 0) return Math.min(debt.installment, remaining);
  return remaining;
}

export type InstallmentPayScope = 'cuota' | 'full' | 'other';

export type InstallmentPayChoices = {
  cuota: number;
  remaining: number;
  /** Month-pay chip only when it is less than what is still owed. */
  hasDistinctMonthPay: boolean;
  revolving: boolean;
};

/** Fixed loans, cards, credicheque and cupos: pay this month, pay all owed, or another amount. */
export function installmentPayChoices(
  debt: Pick<Debt, 'kind' | 'balance' | 'installment'> | undefined
): InstallmentPayChoices | null {
  if (!debt) return null;
  const remaining = Math.max(0, debt.balance || 0);
  if (!(remaining > SETTLED_EPS)) return null;
  const cuota = debt.installment > 0 ? Math.min(debt.installment, remaining) : 0;
  return {
    cuota,
    remaining,
    hasDistinctMonthPay: cuota > SETTLED_EPS && remaining > cuota + SETTLED_EPS,
    revolving: isRevolving(debt),
  };
}

export function amountsMatch(a: number, b: number): boolean {
  return Math.abs(a - b) <= SETTLED_EPS;
}

export function inferInstallmentPayScope(
  choices: InstallmentPayChoices,
  amount: number | null
): InstallmentPayScope {
  if (amount == null || !(amount > 0)) {
    return choices.hasDistinctMonthPay ? 'cuota' : 'full';
  }
  if (amountsMatch(amount, choices.remaining)) return 'full';
  if (choices.hasDistinctMonthPay && amountsMatch(amount, choices.cuota)) return 'cuota';
  return 'other';
}

/** True when this payment brings remaining owed / used to 0. */
export function paymentSettlesInstallment(
  debt: Pick<Debt, 'kind' | 'balance'> | undefined,
  paid: number
): boolean {
  if (!debt || !(paid > 0)) return false;
  return isSettledBalance(Math.max(0, (debt.balance || 0) - paid));
}

/**
 * A fixed loan that reaches 0 leaves live Wealth (kept via closedAt).
 * Cards, credicheque, cupos and rotativo loans keep their cupo at 0 used:
 * they stay open so you can charge or draw from them again.
 */
export function closedAtAfterBalance(
  debt: Pick<Debt, 'kind' | 'closedAt' | 'drawable'>,
  nextBalance: number,
  closedAt: string
): string | undefined {
  if (hasCupo(debt)) return undefined;
  if (isSettledBalance(nextBalance)) return debt.closedAt ?? closedAt;
  return undefined;
}

/**
 * From 1.13.2 a card paid in full stays open. Before that (since 1.5, Sep 2026)
 * paying it off closed it, so a payoff older than this marks a closed card.
 */
export const CUPO_KEPT_OPEN_SINCE = '2026-11-18T05:00:00.000Z';

/** Latest movement touching each debt: a payment, a card charge or a draw from it. */
function lastDebtActivity(
  transactions: Transaction[]
): Map<string, Pick<Transaction, 'type' | 'createdAt'>> {
  const last = new Map<string, Pick<Transaction, 'type' | 'createdAt'>>();
  const touch = (id: string | undefined, tx: Transaction) => {
    if (!id) return;
    const prev = last.get(id);
    if (!prev || tx.createdAt > prev.createdAt) last.set(id, tx);
  };
  for (const tx of transactions) {
    touch(tx.debtId, tx);
    touch(tx.creditDebtId, tx);
    touch(debtIdFromPayAccountId(tx.accountId), tx);
  }
  return last;
}

/** Mark already-zero installment loans as settled (migration + first load). */
export function closePaidInstallments(
  debts: Debt[],
  transactions: Transaction[],
  nowIso = new Date().toISOString()
): { debts: Debt[]; changed: boolean } {
  const lastPay = new Map<string, string>();
  for (const tx of transactions) {
    if (tx.type !== 'debt_payment' || !tx.debtId) continue;
    const prev = lastPay.get(tx.debtId);
    if (!prev || tx.createdAt > prev) lastPay.set(tx.debtId, tx.createdAt);
  }
  const lastTouch = lastDebtActivity(transactions);
  let changed = false;
  const next = debts.map((debt) => {
    // 1.13.2 reopened cards an older version had closed on payoff. Those were
    // history, not cards defined in Wealth (often re-added as a new card), so
    // a card still at 0 whose last movement is that pre-1.13.2 payoff goes back.
    if (isRevolving(debt) && !debt.closedAt && isSettledBalance(debt.balance)) {
      const last = lastTouch.get(debt.id);
      if (last?.type === 'debt_payment' && last.createdAt < CUPO_KEPT_OPEN_SINCE) {
        changed = true;
        return { ...debt, closedAt: last.createdAt };
      }
    }
    if (hasCupo(debt) || debt.closedAt || !isSettledBalance(debt.balance)) {
      return debt;
    }
    changed = true;
    return { ...debt, closedAt: lastPay.get(debt.id) ?? nowIso };
  });
  return { debts: next, changed };
}

export function revolvingAsPayAccounts(
  debts: Debt[],
  labelFor: (debt: Debt) => string
): Account[] {
  return debts.filter((debt) => isRevolving(debt) && isOpenDebt(debt)).map((debt) => ({
    id: payAccountIdForDebt(debt.id),
    nameKey: 'account.creditCard',
    name: labelFor(debt),
    type: 'credit',
    balance: creditAvailable(debt),
  }));
}

/** Every debt money can be drawn from, as picker entries (`debt:<id>`). */
export function drawSourcesAsAccounts(
  debts: Debt[],
  labelFor: (debt: Debt) => string
): Account[] {
  return debts.filter(canDrawFrom).map((debt) => ({
    id: payAccountIdForDebt(debt.id),
    nameKey: 'account.creditCard',
    name: labelFor(debt),
    type: 'credit',
    balance: creditAvailable(debt),
  }));
}

/** The main bank account (where a rotativo or cupo pays out). */
export function mainBankAccount(accounts: Account[]): Account | undefined {
  return accounts.find((a) => a.id === 'bank-main') ?? accounts.find((a) => a.type === 'bank');
}

/**
 * Where a draw can land. A credit card's cash advance: cash or the main bank.
 * A rotativo, credicheque or cupo: only the main bank account.
 */
export function drawDestinations(accounts: Account[], debt: Debt | undefined): Account[] {
  if (!debt) return [];
  const main = mainBankAccount(accounts);
  const card = isRevolving(debt) && revolvingProduct(debt) === 'card';
  const cash = card ? accounts.filter((a) => a.type === 'cash') : [];
  return main ? [...cash, main] : cash;
}

export function debtKind(debt: Pick<Debt, 'kind'>): DebtKind {
  return debt.kind === 'revolving' ? 'revolving' : 'installment';
}

export function isRevolving(debt: Pick<Debt, 'kind'>): boolean {
  return debtKind(debt) === 'revolving';
}

export function revolvingProduct(
  debt: Pick<Debt, 'kind' | 'revolvingProduct'>
): RevolvingProduct {
  if (!isRevolving(debt)) return 'card';
  return debt.revolvingProduct ?? 'card';
}

/** Card, cupo or rotativo loan that money can be drawn from (it has a cupo). */
export function hasCupo(debt: Pick<Debt, 'kind' | 'drawable'>): boolean {
  return isRevolving(debt) || !!debt.drawable;
}

/** Open card, credicheque, cupo or rotativo loan: a cash advance can leave from it. */
export function canDrawFrom(debt: Pick<Debt, 'kind' | 'drawable' | 'closedAt'>): boolean {
  return hasCupo(debt) && isOpenDebt(debt);
}

/** Cupo still available to charge. Over-limit reads as 0. */
export function creditAvailable(
  debt: Pick<Debt, 'kind' | 'creditLimit' | 'balance' | 'drawable'>
): number {
  if (!hasCupo(debt)) return 0;
  return Math.max(0, (debt.creditLimit ?? 0) - (debt.balance || 0));
}

/**
 * How much a charge or draw goes past the card's free cupo. Cards without a
 * limit on file are never blocked (Rumi doesn't know the cupo).
 */
export function creditShortfall(
  debt: Pick<Debt, 'kind' | 'creditLimit' | 'balance' | 'drawable'> | undefined,
  amount: number
): number {
  if (!debt || !hasCupo(debt) || !debt.creditLimit) return 0;
  const missing = roundMoney(amount - creditAvailable(debt));
  return missing > SETTLED_EPS ? missing : 0;
}

export function applyRevolvingCharge(
  debts: Debt[],
  debtId: string | undefined,
  amount: number,
  direction: 1 | -1
): Debt[] {
  if (!debtId || !amount) return debts;
  return debts.map((debt) => {
    if (debt.id !== debtId) return debt;
    const nextBalance = roundMoney(Math.max(0, (debt.balance || 0) + amount * direction));
    return {
      ...debt,
      balance: nextBalance,
      closedAt: nextBalance > SETTLED_EPS ? undefined : debt.closedAt,
    };
  });
}

export function totalOwed(debts: Debt[]): number {
  return debts.reduce((sum, debt) => sum + (debt.balance || 0), 0);
}

export function monthlyDue(debts: Debt[]): number {
  return openDebts(debts).reduce((sum, debt) => sum + (debt.installment || 0), 0);
}

export function revolvingAvailableTotal(debts: Debt[]): number {
  return debts.reduce((sum, debt) => sum + creditAvailable(debt), 0);
}

export function productLabelKey(
  product: RevolvingProduct
): 'wealth.productCard' | 'wealth.productCredicheque' | 'wealth.productLine' {
  if (product === 'credicheque') return 'wealth.productCredicheque';
  if (product === 'line') return 'wealth.productLine';
  return 'wealth.productCard';
}

/**
 * Amount parsers in the app reject 0. Revolving used / this-month pay can be 0.
 */
export function parseNonNegativeAmount(
  raw: string,
  parsePositive: (value: string) => number | null
): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const positive = parsePositive(trimmed);
  if (positive != null) return positive;
  const digits = trimmed.replace(/[^\d]/g, '');
  if (digits === '' || /^0+$/.test(digits)) return 0;
  return null;
}
