import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MoneyText } from '@/src/components/MoneyText';
import { useSaveToast } from '@/src/components/SaveToast';
import { AppText, Button, Card } from '@/src/components/ui';
import { useBankCapture } from '@/src/hooks/useBankCapture';
import { describeSuggestion } from '@/src/hooks/useCategorySuggestion';
import { useFinance } from '@/src/hooks/useFinance';
import { useMoney } from '@/src/hooks/useMoney';
import { useSettings } from '@/src/hooks/useSettings';
import { useLanguage } from '@/src/i18n/LanguageContext';
import type { TranslationKey } from '@/src/i18n/translations';
import { colors, radius, space } from '@/src/theme';
import type { Debt } from '@/src/types/finance';
import { paymentMethodForAccount, resolveSpendAccountId, spendableTotal } from '@/src/utils/accounts';
import { accountForSource, type CapturedMovement } from '@/src/utils/bankCapture';
import { isOpenDebt, isRevolving, payAccountIdForDebt } from '@/src/utils/debts';
import type { DictatedMovement } from '@/src/utils/dictation';
import { buildNoteHistory, fold, suggestCategory, type CategorySuggestion } from '@/src/utils/suggestCategory';

/** At most this many rows; the rest wait behind "show more". */
const VISIBLE = 3;

function isCard(debt: Debt): boolean {
  return isRevolving(debt) && isOpenDebt(debt) && (debt.revolvingProduct ?? 'card') === 'card';
}

/** Whole calendar days between the notification and today. */
function daysAgoOf(postedAt: number, now = new Date()): number {
  const a = new Date(postedAt);
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.max(0, Math.round((start(now) - start(a)) / 86_400_000));
}

/**
 * Rumi Pro, Android: payments and deposits read from bank notifications,
 * waiting for a tap. "Registrar" saves a spend with the category Rumi would
 * suggest; "Revisar" opens Add already filled in; "×" discards it.
 */
export function BankCaptureCard() {
  const { t, language } = useLanguage();
  const { format } = useMoney();
  const capture = useBankCapture();
  const { transactions, accounts, debts, addTransaction } = useFinance();
  const { settings, ensureSpendConceptSub } = useSettings();
  const toast = useSaveToast();
  const [showAll, setShowAll] = useState(false);
  const busy = useRef(false);
  const concepts = useMemo(() => settings.spendConcepts ?? [], [settings.spendConcepts]);
  const history = useMemo(() => buildNoteHistory(transactions), [transactions]);
  const cards = useMemo(() => debts.filter(isCard), [debts]);

  const rows = useMemo(
    () =>
      capture.pending.map((item) => {
        const note = item.merchant || item.source;
        const suggestion =
          item.kind === 'expense' && note
            ? suggestCategory(note, concepts, history, undefined, settings.taughtCategories ?? [])
            : null;
        // Credit purchase: the card it was charged to, when Rumi can tell which.
        let cardDebt: Debt | undefined;
        if (item.credit) {
          const key = fold(item.source);
          cardDebt =
            cards.length === 1
              ? cards[0]
              : cards.find((d) => key && fold(d.name ?? '').includes(key));
        }
        // Spends need money: without enough in the pockets the form explains it.
        const covered = item.credit ? !!cardDebt : spendableTotal(accounts) >= item.amount;
        const oneTap = item.kind === 'expense' && !!suggestion && covered;
        return { item, note, suggestion, cardDebt, oneTap };
      }),
    [capture.pending, concepts, history, settings.taughtCategories, cards, accounts]
  );

  if (!capture.supported || !capture.on) return null;

  if (!capture.access) {
    return (
      <View>
        <AppText variant="overline" color="tertiary" style={styles.sectionLabel}>
          {t('capture.title')}
        </AppText>
        <Card padding="sm" style={styles.card}>
          <AppText variant="body" color="secondary">
            {t('capture.noAccess')}
          </AppText>
          <Button
            variant="secondary"
            size="sm"
            label={t('capture.grant')}
            onPress={capture.openAccess}
            style={styles.grant}
          />
        </Card>
      </View>
    );
  }

  if (rows.length === 0) return null;

  function dayLabel(postedAt: number): string {
    const days = daysAgoOf(postedAt);
    if (days === 0) return t('capture.today');
    if (days === 1) return t('capture.yesterday');
    return new Date(postedAt).toLocaleDateString(language === 'es' ? 'es-CO' : 'en-US', {
      day: 'numeric',
      month: 'short',
    });
  }

  function review(item: CapturedMovement, cardDebt?: Debt) {
    const account = accountForSource(accounts, item.source);
    const movement: DictatedMovement = {
      type: item.kind,
      amount: item.amount,
      note: item.merchant || item.source,
      accountId: cardDebt ? undefined : account?.id,
      debtId: cardDebt?.id,
      daysAgo: daysAgoOf(item.postedAt),
    };
    router.push({
      pathname: '/agregar',
      params: { intent: item.kind === 'income' ? 'earn' : 'spend', captured: JSON.stringify(movement) },
    });
  }

  async function register(
    item: CapturedMovement,
    note: string,
    suggestion: CategorySuggestion,
    cardDebt?: Debt
  ) {
    if (busy.current) return;
    busy.current = true;
    try {
      let subId: string | undefined;
      if (suggestion.create) {
        const { create } = suggestion;
        const parent = concepts.find((c) => c.id === create.conceptId);
        subId = (
          await ensureSpendConceptSub({
            conceptId: parent?.id,
            conceptName: parent?.name ?? t(`newCat.${create.concept}` as TranslationKey),
            subName: t(`newSub.${create.sub}` as TranslationKey),
            isAnt: create.isAnt,
          })
        )?.subId;
      } else {
        subId = suggestion.subId;
      }
      if (!subId) throw new Error('no category');
      const account = cardDebt
        ? undefined
        : accountForSource(accounts, item.source) ??
          accounts.find((a) => a.id === resolveSpendAccountId(accounts, undefined, item.amount));
      await addTransaction({
        type: 'expense',
        amount: item.amount,
        categoryId: subId,
        paymentMethod: cardDebt ? 'credit' : paymentMethodForAccount(account, 'debit'),
        accountId: cardDebt ? payAccountIdForDebt(cardDebt.id) : account?.id,
        note,
        createdAt: new Date(item.postedAt).toISOString(),
      });
      capture.remove(item.id);
      toast.show({
        tone: 'expense',
        kicker: t('capture.saved'),
        title: describeSuggestion(suggestion, concepts, t).label || note,
        amount: format(item.amount),
      });
    } catch {
      // Could not save it as is: the form lets the person finish it.
      review(item, cardDebt);
    } finally {
      busy.current = false;
    }
  }

  const visible = showAll ? rows : rows.slice(0, VISIBLE);

  return (
    <View>
      <AppText variant="overline" color="tertiary" style={styles.sectionLabel}>
        {t('capture.title')}
      </AppText>
      <Card padding="sm" style={styles.card}>
        {visible.map(({ item, note, suggestion, cardDebt, oneTap }, index) => {
          const income = item.kind === 'income';
          const category = suggestion ? describeSuggestion(suggestion, concepts, t).label : '';
          const meta = [
            income ? t('capture.income') : category || t('capture.pickCategory'),
            item.source,
            dayLabel(item.postedAt),
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <View key={item.id} style={[styles.row, index > 0 && styles.rowDivider]}>
              <View style={styles.rowTop}>
                <MaterialCommunityIcons
                  name={income ? 'arrow-down-circle-outline' : item.credit ? 'credit-card-outline' : 'cart-outline'}
                  size={20}
                  color={income ? colors.status.success : colors.text.secondary}
                />
                <View style={styles.rowMain}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {note || t('capture.unknown')}
                  </AppText>
                  <AppText variant="caption" color="tertiary" numberOfLines={1}>
                    {meta}
                  </AppText>
                </View>
                <MoneyText style={[styles.amount, income && styles.amountIncome]}>
                  {`${income ? '+' : ''}${format(item.amount)}`}
                </MoneyText>
              </View>
              <View style={styles.actions}>
                {oneTap && suggestion ? (
                  <Button
                    size="sm"
                    label={t('capture.register')}
                    onPress={() => void register(item, note, suggestion, cardDebt)}
                  />
                ) : null}
                <Button
                  size="sm"
                  variant={oneTap ? 'tertiary' : 'secondary'}
                  label={t('capture.review')}
                  onPress={() => review(item, cardDebt)}
                />
                <Pressable
                  onPress={() => capture.remove(item.id)}
                  hitSlop={10}
                  style={styles.dismiss}
                  accessibilityRole="button"
                  accessibilityLabel={t('capture.dismiss')}>
                  <MaterialCommunityIcons name="close" size={18} color={colors.text.tertiary} />
                </Pressable>
              </View>
            </View>
          );
        })}
        {rows.length > VISIBLE ? (
          <Button
            variant="tertiary"
            size="sm"
            label={showAll ? t('capture.showLess') : t('capture.showMore', { count: rows.length - VISIBLE })}
            onPress={() => setShowAll((v) => !v)}
            style={styles.more}
          />
        ) : null}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionLabel: { marginBottom: space.sm },
  card: { gap: 0 },
  grant: { alignSelf: 'flex-start', marginTop: space.sm },
  row: { paddingVertical: space.sm, gap: space.sm },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.border.subtle },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  rowMain: { flex: 1, gap: 2 },
  amount: { fontFamily: 'DMSans_600SemiBold', fontSize: 15, color: colors.text.primary },
  amountIncome: { color: colors.status.success },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: 28 },
  dismiss: {
    marginLeft: 'auto',
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  more: { alignSelf: 'flex-start' },
});
