import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { QuickCategoryPicker } from '@/src/components/QuickCategoryPicker';
import { NoMoneyHint } from '@/src/components/NoMoneyHint';
import { CategorySuggestionHint } from '@/src/components/CategorySuggestionHint';
import { AccountChoiceChips } from '@/src/components/AccountChoiceChips';
import { CategorySearch, CATEGORY_SEARCH_MIN_SUBS } from '@/src/components/CategorySearch';
import type { SavedMovement } from '@/src/components/ExpenseForm';
import { KeyboardSafeScroll } from '@/src/components/KeyboardSafe';
import { ConceptIcon } from '@/src/components/ConceptIcon';
import { SpendDateChip } from '@/src/components/SpendDateChip';
import { findSpendSub, flattenSpendSubs, isGeneralSubName, subColor } from '@/src/data/spendConcepts';
import type { FriendlyIntent } from '@/src/data/friendlyTemplates';
import { useFundsCheck } from '@/src/hooks/useFundsCheck';
import { useFinance } from '@/src/hooks/useFinance';
import { useMoney } from '@/src/hooks/useMoney';
import { formatAmountTyping } from '@/src/utils/money';
import { usualSourceAccounts, usualSpendCategories, pickUsual } from '@/src/utils/habits';
import { useSettings } from '@/src/hooks/useSettings';
import { useCategorySuggestion } from '@/src/hooks/useCategorySuggestion';
import { usePickableSpendConcepts } from '@/src/hooks/useSpendConcepts';
import { useLanguage } from '@/src/i18n/LanguageContext';
import type { TranslationKey } from '@/src/i18n/translations';
import { palette, radii } from '@/src/theme/colors';
import {
  accountsForExpenseSource,
  defaultSpendAccountId,
  paymentMethodForAccount,
} from '@/src/utils/accounts';
import { debtIdFromPayAccountId, openDebts, payAccountIdForDebt } from '@/src/utils/debts';
import { movementNotifyCopy } from '@/src/utils/movementNotify';
import { notifyExpenseRegistered } from '@/src/utils/notifications';
import { tapFeedback } from '@/src/utils/selectFeedback';
import { dictatedDate, type DictatedMovement } from '@/src/utils/dictation';
import { appAlert } from '@/src/components/AppAlert';

const MAX_CHIPS = 8;

/** Expense is this form; the other kinds open the guided flow at their first question. */
const KINDS: { id: FriendlyIntent; labelKey: TranslationKey }[] = [
  { id: 'spend', labelKey: 'quick.kind.spend' },
  { id: 'earn', labelKey: 'quick.kind.earn' },
  { id: 'move', labelKey: 'quick.kind.move' },
  { id: 'debt', labelKey: 'quick.kind.debt' },
];

type Props = {
  onSaved?: (result: SavedMovement) => void;
  /** Opens the guided flow for this intent, carrying the amount already typed. */
  onOpenGuided: (intent: FriendlyIntent, amount?: string) => void;
  /** Shown first, scrolling with the form (the dictation bar). */
  header?: ReactNode;
  /** A spend dictated at the top of Add; a new id applies it again. */
  dictated?: { id: number; movement: DictatedMovement };
};

/**
 * One-screen expense: amount, a recent subcategory, the account it came
 * from, save. Everything else (income, moves, debt payments, new
 * subcategories) opens the guided flow.
 */
export function QuickSpendForm({ onSaved, onOpenGuided, dictated, header }: Props) {
  const { t } = useLanguage();
  const { formatPlain, parse, currency } = useMoney();
  const { settings, updateQuickTemplate, teachCategory } = useSettings();
  const { addTransaction, totalForPeriod, accounts, debts, transactions } = useFinance();
  const spendConcepts = usePickableSpendConcepts();

  // The subcategories logged most first (ties: the latest), then the rest of the tree.
  const { categoryChips, hasRecent } = useMemo(() => {
    const ids = usualSpendCategories(transactions)
      .filter((id) => findSpendSub(spendConcepts, id))
      .slice(0, MAX_CHIPS);
    const recentCount = ids.length;
    for (const sub of flattenSpendSubs(spendConcepts)) {
      if (ids.length >= MAX_CHIPS) break;
      if (!ids.includes(sub.id)) ids.push(sub.id);
    }
    const chips = ids
      .map((id) => findSpendSub(spendConcepts, id))
      .filter((hit): hit is NonNullable<typeof hit> => !!hit)
      .map(({ concept, sub }) => ({
        id: sub.id,
        label: isGeneralSubName(sub.name) ? concept.name : sub.name,
        color: subColor(concept, sub),
        icon: concept.icon,
      }));
    return { categoryChips: chips, hasRecent: recentCount > 0 };
  }, [transactions, spendConcepts]);

  const [amount, setAmount] = useState('');
  // Once the amount is typed, only pockets that cover all of it are offered (cards stay).
  const need = parse(amount) ?? undefined;
  const payAccounts = useMemo(() => {
    const debtLabel = (debt: (typeof debts)[number]) =>
      debt.nameKey ? t(debt.nameKey as TranslationKey) : debt.name ?? t('debt.mainCard');
    return [
      ...accountsForExpenseSource(accounts, 'debit', { need }),
      ...accountsForExpenseSource(accounts, 'credit', { debts: openDebts(debts), debtLabel }),
    ];
  }, [accounts, debts, t, need]);

  const [pickedCategoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  // "Other category" opens a picker right here: the amount stays typed.
  const [pickerOpen, setPickerOpen] = useState(false);
  // Until the user picks one, the description decides: an existing subcategory,
  // or one created on save ("fútbol" → Deporte · Fútbol).
  // What is typed in the category search moves the selection too, ahead of
  // the description: "almuerzo" there marks + Alimentación · Almuerzo.
  const [categoryQuery, setCategoryQuery] = useState('');
  const hintSource = categoryQuery.trim() ? categoryQuery : note;
  const hint = useCategorySuggestion(hintSource, spendConcepts);
  const autoSubId =
    !pickedCategoryId && hint.suggestion && !hint.suggestion.create ? hint.suggestion.subId : null;
  const autoCreate = !pickedCategoryId && !!hint.suggestion?.create;
  // Otherwise, with history, preselect the last-used subcategory; on a fresh install let the user pick.
  // Once a description is typed it decides, never the last-used chip: an
  // unrecognized one leaves the pick to the user instead of keeping "Mercado".
  const noteTyped = hintSource.trim().length > 0;
  const categoryId =
    pickedCategoryId ??
    autoSubId ??
    (autoCreate || noteTyped ? null : hasRecent ? categoryChips[0]?.id ?? null : null);
  const [pickedAccountId, setPickedAccountId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const savingLock = useRef(false);
  const checkFunds = useFundsCheck();
  // Said with the voice: "ayer", "el sábado"… 0 = today.
  const [daysAgo, setDaysAgo] = useState(0);
  const spentOn = daysAgo > 0 ? dictatedDate(daysAgo) : null;

  // A sentence dictated at the top of Add fills the form, as if typed.
  const appliedDictation = useRef<number | null>(null);
  useEffect(() => {
    if (!dictated || appliedDictation.current === dictated.id) return;
    appliedDictation.current = dictated.id;
    const movement = dictated.movement;
    if (movement.amount) setAmount(formatAmountTyping(String(movement.amount), currency));
    // The description decides the category again.
    setNote(movement.note);
    setCategoryId(null);
    setCategoryQuery('');
    // Charged to a card by name: that card, nothing else to choose.
    const card = movement.debtId
      ? payAccounts.find((a) => a.id === payAccountIdForDebt(movement.debtId!))
      : undefined;
    if (card) {
      setPickedAccountId(card.id);
    } else if (movement.accountId) {
      const said = accounts.find((a) => a.id === movement.accountId);
      const match =
        payAccounts.find((a) => a.id === movement.accountId) ??
        (said?.type === 'credit' ? payAccounts.find((a) => a.type === 'credit') : undefined);
      if (match) setPickedAccountId(match.id);
    }
    setDaysAgo(movement.daysAgo);
  }, [dictated, accounts, payAccounts, currency]);

  // Until the user picks one, the account this subcategory is usually paid from.
  // When that one doesn't cover the amount it isn't offered, so the next
  // habitual one (or the fullest pocket) takes its place.
  const accountId = useMemo(() => {
    // A pocket picked by hand stays only while it still covers the amount.
    if (pickedAccountId && payAccounts.some((a) => a.id === pickedAccountId)) return pickedAccountId;
    const usual = pickUsual(usualSourceAccounts(transactions, { type: 'expense', categoryId }), payAccounts);
    if (usual) return usual;
    return payAccounts.some((a) => a.type !== 'credit')
      ? defaultSpendAccountId(accounts, { amount: need })
      : payAccounts[0]?.id ?? defaultSpendAccountId(accounts);
  }, [pickedAccountId, categoryId, transactions, payAccounts, accounts, need]);

  // A subcategory picked through search shows up first, selected.
  const visibleChips = useMemo(() => {
    if (!categoryId || categoryChips.some((c) => c.id === categoryId)) return categoryChips;
    const hit = findSpendSub(spendConcepts, categoryId);
    if (!hit) return categoryChips;
    return [
      {
        id: hit.sub.id,
        label: isGeneralSubName(hit.sub.name) ? hit.concept.name : hit.sub.name,
        color: subColor(hit.concept, hit.sub),
        icon: hit.concept.icon,
      },
      ...categoryChips,
    ];
  }, [categoryId, categoryChips, spendConcepts]);

  const parsed = parse(amount);
  const canSave = !!parsed && (!!categoryId || autoCreate) && !!accountId && !saving;

  async function save() {
    if (savingLock.current || !parsed || (!categoryId && !autoCreate) || !accountId) return;
    if (!checkFunds({ type: 'expense', amount: parsed, accountId })) return;
    savingLock.current = true;
    setSaving(true);
    try {
      // A subcategory the description asked for is created only now, on save.
      const subId = autoCreate ? (await hint.resolve())?.subId : categoryId;
      if (!subId) throw new Error('no category');
      const beforeExpense = totalForPeriod('hoy', 'expense');
      const isCard = !!debtIdFromPayAccountId(accountId);
      await addTransaction({
        type: 'expense',
        amount: parsed,
        categoryId: subId,
        paymentMethod: isCard
          ? 'credit'
          : paymentMethodForAccount(accounts.find((a) => a.id === accountId), 'debit'),
        accountId,
        note,
        // Dictated for another day: same time of day, that date.
        createdAt: spentOn ? dictatedDate(daysAgo).toISOString() : undefined,
      });
      // Saved: from here nothing may keep the screen open or say the save failed.
      try {
        await updateQuickTemplate({ categoryId: subId, amount: parsed, note: note.trim() || undefined });
        // Picked by hand for this description: Rumi learns it for next time.
        if (pickedCategoryId && note.trim()) await teachCategory(note, subId);
      } catch {
        // A missed template or lesson is not worth an error after the spend is in.
      }

      if (settings.notifyOnExpense) {
        const copy = movementNotifyCopy({
          t,
          type: 'expense',
          amount: formatPlain(parsed),
          transactions,
          spendConcepts,
          accounts,
          categoryId: subId,
          accountId,
          note,
        });
        void notifyExpenseRegistered(copy.title, copy.body).catch(() => undefined);
      }
      onSaved?.({
        kind: 'expense',
        // "Today you're at…" only grows when it was today.
        amount: spentOn ? beforeExpense : beforeExpense + parsed,
        added: parsed,
        categoryId: subId,
      });
    } catch {
      appAlert(t('add.invalidTitle'), t('add.saveError'), undefined, { tone: 'warning' });
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  }

  return (
    <KeyboardSafeScroll
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.body}>
      {header}
      <View style={styles.kindRow} accessibilityRole="tablist">
        {KINDS.map((kind) => {
          const on = kind.id === 'spend';
          return (
            <Pressable
              key={kind.id}
              onPress={() => {
                if (on) return;
                tapFeedback();
                onOpenGuided(kind.id, amount || undefined);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.kindBtn, on && styles.kindOn]}>
              <Text
                numberOfLines={1}
                style={[styles.kindText, on && styles.kindTextOn]}>
                {t(kind.labelKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.card}>
        <View style={styles.amountRow}>
          <Text style={styles.currency} maxFontSizeMultiplier={1.2}>
            $
          </Text>
          <TextInput
            testID="quick-amount"
            value={formatAmountTyping(amount, currency)}
            onChangeText={(text) => setAmount(formatAmountTyping(text, currency))}
            placeholder="0"
            placeholderTextColor={palette.inkMuted}
            keyboardType="decimal-pad"
            autoFocus
            style={styles.amountInput}
            maxFontSizeMultiplier={1.2}
            accessibilityLabel={t('add.kicker')}
          />
        </View>

        <SpendDateChip
          daysAgo={daysAgo}
          onChange={setDaysAgo}
          leading={<Text style={styles.section}>{t('quick.what')}</Text>}
        />
        {flattenSpendSubs(spendConcepts).length > CATEGORY_SEARCH_MIN_SUBS ? (
          <CategorySearch
            concepts={spendConcepts}
            query={categoryQuery}
            onQueryChange={setCategoryQuery}
            inlineSuggestion={false}
            onPick={(_conceptId, subId) => {
              setCategoryId(subId);
              setCategoryQuery('');
              Keyboard.dismiss();
            }}
          />
        ) : null}
        {categoryChips.length === 0 ? (
          <Text style={styles.hint}>{t('quick.noCategories')}</Text>
        ) : null}
        <View style={styles.chipWrap}>
          {autoCreate && hint.label ? (
            // Where the description sends it, created on save: shown selected.
            <View
              accessible
              accessibilityLabel={t('suggest.willCreate', { category: hint.label })}
              accessibilityState={{ selected: true }}
              style={[styles.chip, styles.chipOn]}>
              <ConceptIcon icon={hint.concept?.icon} color={palette.white} size={16} />
              <Text style={[styles.chipText, styles.chipTextOn]}>＋ {hint.label}</Text>
            </View>
          ) : null}
          {visibleChips.map((chip) => {
            const on = chip.id === categoryId;
            return (
              <Pressable
                key={chip.id}
                onPress={() => {
                  tapFeedback();
                  setCategoryId(chip.id);
                  // Amount is typed first; picking a category reveals accounts + Save
                  // (iOS decimal pad has no "Done" key).
                  Keyboard.dismiss();
                }}
                style={[styles.chip, on && styles.chipOn]}>
                <ConceptIcon icon={chip.icon} color={on ? palette.white : chip.color} size={16} />
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{chip.label}</Text>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: pickerOpen }}
            onPress={() => {
              tapFeedback();
              Keyboard.dismiss();
              setPickerOpen((v) => !v);
            }}
            style={[styles.chip, styles.chipGhost, pickerOpen && styles.chipGhostOn]}>
            <Text style={styles.chipText}>{t('quick.otherCategory')}</Text>
          </Pressable>
        </View>
        {pickerOpen ? (
          <QuickCategoryPicker
            concepts={spendConcepts}
            onPick={(subId) => {
              setCategoryId(subId);
              setPickerOpen(false);
            }}
          />
        ) : null}

        <Text style={styles.section}>{t('quick.from')}</Text>
        {payAccounts.every((a) => a.type === 'credit') ? (
          <NoMoneyHint cardsToo={payAccounts.length > 0} need={need} />
        ) : null}
        <AccountChoiceChips
          accounts={payAccounts}
          selectedId={accountId}
          onSelect={(id) => setPickedAccountId(id)}
          allowAddWallet={false}
        />

        <TextInput
          testID="quick-note"
          value={note}
          onChangeText={setNote}
          placeholder={t('add.notePlaceholder')}
          placeholderTextColor={palette.inkMuted}
          style={styles.noteInput}
          returnKeyType="done"
        />
        <CategorySuggestionHint
          hint={hint}
          selectedSubId={categoryId}
          auto={!pickedCategoryId}
          onApply={(_conceptId, subId) => setCategoryId(subId)}
        />
        {hintSource.trim().length >= 4 && !pickedCategoryId && !hint.suggestion ? (
          <Text style={styles.hint}>{t('quick.pickForNote')}</Text>
        ) : null}

        <Pressable
          onPress={() => void save()}
          disabled={!canSave}
          style={[styles.primary, !canSave && styles.primaryOff]}>
          <Text style={styles.primaryText}>
            {saving
              ? t('add.saving')
              : parsed
                ? t('quick.saveAmount', { amount: formatPlain(parsed) })
                : t('quick.save')}
          </Text>
        </Pressable>
      </View>

    </KeyboardSafeScroll>
  );
}

const styles = StyleSheet.create({
  kindRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(15,28,36,0.06)',
    borderRadius: radii.md,
    padding: 3,
    gap: 3,
  },
  kindBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  kindOn: {
    backgroundColor: palette.surfaceSolid,
    shadowColor: palette.shadow,
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  kindText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: palette.inkMuted,
  },
  kindTextOn: {
    fontFamily: 'DMSans_700Bold',
    color: palette.ink,
  },
  body: {
    paddingTop: 4,
    paddingBottom: 48,
    gap: 12,
  },
  card: {
    backgroundColor: palette.surfaceSolid,
    borderRadius: radii.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 12,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderBottomWidth: 2,
    borderBottomColor: palette.accent,
    gap: 4,
  },
  currency: {
    fontFamily: 'Fraunces_700Bold',
    fontSize: 36,
    color: palette.accent,
    marginBottom: 8,
  },
  amountInput: {
    flex: 1,
    fontFamily: 'Fraunces_700Bold',
    fontSize: 48,
    color: palette.ink,
    paddingVertical: 6,
  },
  section: {
    marginTop: 4,
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: palette.inkMuted,
  },
  hint: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: palette.inkMuted,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: '#F7FAFC',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  chipOn: {
    backgroundColor: palette.accent,
    borderColor: palette.accent,
  },
  chipGhostOn: { borderColor: palette.accentDeep },
  chipGhost: {
    backgroundColor: 'transparent',
    borderStyle: 'dashed',
  },
  chipText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: palette.ink,
  },
  chipTextOn: { color: palette.white },
  noteInput: {
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'DMSans_400Regular',
    color: palette.ink,
    backgroundColor: '#fff',
  },
  primary: {
    backgroundColor: palette.accent,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryOff: { opacity: 0.45 },
  primaryText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 16,
    color: palette.white,
  },
});
