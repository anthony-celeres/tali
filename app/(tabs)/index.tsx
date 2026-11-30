import { useRouter } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LedgerRow } from '@/src/components/LedgerRow';
import { CalendarDateField } from '@/src/components/CalendarDateField';
import { DateRangeFields } from '@/src/components/DateRangeFields';
import { TaliInsights } from '@/src/components/TaliInsights';
import { useFinancialOverview } from '@/src/store/useFinancialOverview';
import { WalletCard } from '@/src/components/WalletCard';
import { KwartaColors } from '@/src/constants/theme';
import { groupLedgerEntries } from '@/src/domain/ledger';
import { TransactionTotals } from '@/src/components/TransactionTotals';
import { formatMonthLabel, toLocalDateKey } from '@/src/domain/summary';
import { formatCalendarDate } from '@/src/domain/calendar';
import { formatCentavos } from '@/src/domain/money';
import { getBudgetLimits } from '@/src/domain/budget';
import { getPurchaseAllowance } from '@/src/domain/purchaseCheck';
import { getSummaryRange, shiftSummaryRange } from '@/src/domain/summaryPeriod';
import type { SummaryPeriod } from '@/src/domain/summaryPeriod';
import { isSampleExpense } from '@/src/domain/wallet';
import { useKwartaStore } from '@/src/store/useKwartaStore';

const ledgerPeriods = [{ key: 'daily', label: 'Daily' }, { key: 'weekly', label: 'Weekly' }, { key: 'monthly', label: 'Monthly' }] as const;

const filters = [
  { value: 'all', label: 'All' },
  { value: 'income', label: 'Earnings' },
  { value: 'expense', label: 'Expenses' },
] as const;

function formatDateHeading(dateKey: string): string {
  if (dateKey === toLocalDateKey()) return 'Today';
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (dateKey === toLocalDateKey(yesterday)) return 'Yesterday';

  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export default function HomeScreen() {
  const router = useRouter();
  const expenses = useKwartaStore((state) => state.expenses);
  const income = useKwartaStore((state) => state.income);
  const categories = useKwartaStore((state) => state.categories);
  const { totals, plan, settings, advisories, includesSamples, availableBalance, now } = useFinancialOverview();
  const { currency } = settings;
  const currencyIncrement = currency === 'JPY' ? 100 : 1;
  const dailyBudget = getBudgetLimits(settings).daily ?? 0;
  const purchaseAllowance = plan ? getPurchaseAllowance(plan.dynamicDailyBudget, plan.spentToday, dailyBudget) : null;
  const displayedDynamicBudget = Math.floor((plan?.dynamicDailyBudget ?? 0) / currencyIncrement) * currencyIncrement;
  const displayedSetBudget = Math.round(dailyBudget / currencyIncrement) * currencyIncrement;
  const comparison = displayedDynamicBudget === displayedSetBudget ? '=' : displayedDynamicBudget > displayedSetBudget ? '>' : '<';
  const [recordPeriod, setRecordPeriod] = useState<SummaryPeriod>('monthly');
  const [recordDate, setRecordDate] = useState<string | null>(null);
  const currentDate = recordDate ?? toLocalDateKey(now);
  const periodRange = getSummaryRange(currentDate, recordPeriod);
  const activeCategory = useKwartaStore((state) => state.activeCategoryFilter);
  const setActiveCategory = useKwartaStore((state) => state.setActiveCategoryFilter);
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('all');
  const [showRange, setShowRange] = useState(false);
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');

  function clearRange() {
    setRangeStart('');
    setRangeEnd('');
    setShowRange(false);
  }

  function inRange(date: string) {
    if (!showRange || (!rangeStart && !rangeEnd)) return date >= periodRange.start && date <= periodRange.end;
    return (!rangeStart || date >= rangeStart) && (!rangeEnd || date <= rangeEnd);
  }

  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );
  const periodExpenses = expenses.filter((entry) => inRange(entry.spentAt));
  const periodIncome = income.filter((entry) => inRange(entry.receivedAt));
  const groups = (() => {
    const visibleExpenses = filter === 'expense' && activeCategory
      ? periodExpenses.filter((entry) => entry.categoryId === activeCategory)
      : periodExpenses;
    return groupLedgerEntries(filter === 'income' ? [] : visibleExpenses, filter === 'expense' ? [] : periodIncome);
  })();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <WalletCard currency={currency} balanceCentavos={totals.balance} />

      <View style={styles.dailyBudgetCard}>
        <Text accessibilityRole="header" style={styles.dailyBudgetTitle}>Daily Budget</Text>
        {plan ? (
          <View style={styles.dailyBudgetComparison} accessibilityLiveRegion="polite">
            <View style={styles.dailyBudgetValue}>
              <Text style={styles.dailyBudgetAmount}>{formatCentavos(displayedDynamicBudget, currency)}</Text>
              <Text style={styles.month}>Dynamic</Text>
            </View>
            {dailyBudget > 0 ? (
              <>
                <Text style={styles.dailyBudgetAmount} accessibilityLabel={comparison === '=' ? 'equals' : comparison === '>' ? 'is higher than' : 'is lower than'}>{comparison}</Text>
                <View style={styles.dailyBudgetValue}>
                  <Text style={styles.dailyBudgetAmount}>{formatCentavos(displayedSetBudget, currency)}</Text>
                  <Text style={styles.month}>Set limit</Text>
                </View>
              </>
            ) : null}
          </View>
        ) : (
          <Text style={styles.month}>{settings.budgetCentavos > 0 && settings.budgetStartDate
            ? `Available when monitoring starts on ${formatCalendarDate(settings.budgetStartDate)}.`
            : 'Set a budget to see your daily amount.'}</Text>
        )}
      </View>

      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={() => { setFilter('all'); router.push('/add-income'); }} style={[styles.action, styles.primary]}>
          <ArrowDownLeft size={18} color={KwartaColors.earnings} />
          <Text style={[styles.actionLabel, styles.primaryLabel]}>Add money</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => { setFilter('all'); router.push('/add-expense'); }} style={[styles.action, styles.expenseAction]}>
          <ArrowUpRight size={18} color={KwartaColors.destructive} />
          <Text style={[styles.actionLabel, styles.expenseAmount]}>Add expense</Text>
        </Pressable>
      </View>

      <TaliInsights advisories={advisories} plan={plan} currency={currency} includesSamples={includesSamples}
        availableBalance={availableBalance} purchaseAllowance={purchaseAllowance} dailyBudget={dailyBudget}
        onOpenBudget={settings.budgetCentavos <= 0 ? () => router.push('/(tabs)/settings') : undefined} />

      <View style={styles.ledgerHeader}>
        <Text accessibilityRole="header" style={styles.heading}>Cash Flow</Text>
        <Text style={styles.month}>Totals</Text>
      </View>
      <TransactionTotals earned={totals.earned} spent={totals.spent} currency={currency} />

      <View style={styles.ledgerHeader}>
        <Text accessibilityRole="header" style={styles.recordsHeading}>Transactions</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Custom transaction dates" accessibilityState={{ expanded: showRange }}
          onPress={() => showRange ? clearRange() : setShowRange(true)} style={[styles.monthButtonLabel, styles.rangeToggle]}>
          <CalendarDays size={14} color={KwartaColors.textMuted} />
          <Text style={styles.month}>{showRange ? 'Close custom range' : 'Custom range'}</Text>
        </Pressable>
      </View>
      <View style={styles.filters}>
        {ledgerPeriods.map(({ key, label }) => (
          <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${label} transactions`}
            accessibilityState={{ selected: !showRange && recordPeriod === key }}
            onPress={() => { clearRange(); setRecordPeriod(key); }}
            style={[styles.filter, !showRange && recordPeriod === key && styles.selected]}>
            <Text style={[styles.filterLabel, !showRange && recordPeriod === key && styles.selectedLabel]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {showRange ? <DateRangeFields start={rangeStart} end={rangeEnd} setStart={setRangeStart} setEnd={setRangeEnd} clear={clearRange} /> : (
        <View style={styles.monthControl}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous transaction period"
            onPress={() => setRecordDate(shiftSummaryRange(currentDate, recordPeriod, -1))} style={styles.monthButton}>
            <ChevronLeft size={18} color={KwartaColors.text} />
          </Pressable>
          <CalendarDateField label={recordPeriod === 'monthly' ? 'Choose transaction month' : recordPeriod === 'weekly' ? 'Choose a day in the transaction week' : 'Choose transaction day'}
            value={currentDate} selectMonth={recordPeriod === 'monthly'} onChange={setRecordDate}
            displayLabel={recordPeriod === 'monthly' ? formatMonthLabel(periodRange.start.slice(0, 7))
              : recordPeriod === 'daily' ? formatCalendarDate(currentDate)
                : formatCalendarDate(periodRange.start) + ' – ' + formatCalendarDate(periodRange.end)} />
          <Pressable accessibilityRole="button" accessibilityLabel="Next transaction period"
            onPress={() => setRecordDate(shiftSummaryRange(currentDate, recordPeriod, 1))} style={styles.monthButton}>
            <ChevronRight size={18} color={KwartaColors.text} />
          </Pressable>
        </View>
      )}

      <View style={styles.filters}>
        {filters.map(({ value, label }) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === value }}
            onPress={() => setFilter(value)}
            style={[styles.filter, filter === value && styles.selected]}
          >
            <Text style={[styles.filterLabel, filter === value && styles.selectedLabel]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {filter === 'expense' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: !activeCategory }} onPress={() => setActiveCategory(null)} style={[styles.filter, !activeCategory && styles.selected]}>
            <Text style={[styles.filterLabel, !activeCategory && styles.selectedLabel]}>All categories</Text>
          </Pressable>
          {categories.filter((category) => !category.isArchived || category.id === activeCategory).map((category) => (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityState={{ selected: activeCategory === category.id }}
              onPress={() => setActiveCategory(category.id)}
              style={[styles.filter, activeCategory === category.id && styles.selected]}
            >
              <Text style={[styles.filterLabel, activeCategory === category.id && styles.selectedLabel]}>{category.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {groups.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{filter === 'income' ? 'No earnings in this period' : filter === 'expense' ? 'No matching expenses' : 'No transactions in this period'}</Text>
        </View>
      ) : (
        groups.map(({ date, rows }) => (
          <View key={date} style={styles.group}>
            <Text accessibilityRole="header" style={styles.date}>{formatDateHeading(date)}</Text>
            <View style={styles.rows}>
              {rows.map(({ kind, record }, index) => {
                const route = kind === 'income' ? '/add-income' : '/add-expense';
                const category = kind === 'expense' ? categoryMap.get(record.categoryId) : undefined;
                const title = kind === 'income' ? record.source || 'Earnings' : category?.name ?? 'Other';
                const detail = kind === 'income' ? 'Earnings' : [isSampleExpense(record) && 'Sample', record.note].filter(Boolean).join(' · ');
                return (
                  <View key={kind + record.id} style={index > 0 && styles.rowDivider}>
                    <LedgerRow
                      kind={kind}
                      title={title}
                      detail={kind === 'income' && !record.source ? undefined : detail}
                      categoryIcon={category?.icon}
                      amountCentavos={record.amountCentavos}
                      currency={currency}
                      onPress={() => router.push({ pathname: route, params: { id: record.id } })}
                    />
                  </View>
                );
              })}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: KwartaColors.bg },
  content: {
    width: '100%',
    maxWidth: 620,
    alignSelf: 'center',
    paddingTop: 8,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 12,
  },
  actions: { flexDirection: 'row', gap: 8 },
  action: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: KwartaColors.border,
    backgroundColor: KwartaColors.surface,
  },
  primary: { borderColor: KwartaColors.earnings },
  expenseAction: { borderColor: KwartaColors.destructive },
  actionLabel: { flexShrink: 1, color: KwartaColors.text, fontSize: 14, fontWeight: '700' },
  primaryLabel: { color: KwartaColors.earnings },
  ledgerHeader: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heading: { color: KwartaColors.text, fontSize: 25, letterSpacing: -0.7, fontWeight: '800' },
  dailyBudgetCard: { backgroundColor: KwartaColors.surface, borderColor: KwartaColors.border, borderWidth: 1, borderRadius: 16, padding: 16, gap: 5 },
  dailyBudgetTitle: { color: KwartaColors.text, fontSize: 15, fontWeight: '700' },
  dailyBudgetComparison: { flexDirection: 'row', alignItems: 'flex-start', columnGap: 8 },
  dailyBudgetValue: { flexShrink: 1, minWidth: 0, gap: 2 },
  dailyBudgetAmount: { color: KwartaColors.earnings, fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
  recordsHeading: { color: KwartaColors.text, fontSize: 17, fontWeight: '800' },
  monthControl: { flexDirection: 'row', alignItems: 'center', backgroundColor: KwartaColors.surface, borderColor: KwartaColors.border, borderWidth: 1, borderRadius: 10 },
  monthButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  monthButtonLabel: { minHeight: 44, justifyContent: 'center' },
  rangeToggle: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  month: { color: KwartaColors.textMuted, fontSize: 13, fontWeight: '700' },
  expenseAmount: { color: KwartaColors.destructive },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    backgroundColor: KwartaColors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: KwartaColors.border,
  },
  selected: { backgroundColor: KwartaColors.primarySoft, borderColor: KwartaColors.primarySoft },
  filterLabel: { color: KwartaColors.textMuted, fontSize: 13, fontWeight: '600' },
  selectedLabel: { color: KwartaColors.primaryDark, fontWeight: '800' },
  categories: { gap: 6 },
  group: { gap: 6 },
  date: { color: KwartaColors.textMuted, fontSize: 13, fontWeight: '700', marginLeft: 2 },
  rows: { borderRadius: 10, borderWidth: 1, borderColor: KwartaColors.border, overflow: 'hidden' },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: KwartaColors.border },
  empty: {
    backgroundColor: KwartaColors.surface,
    borderColor: KwartaColors.border,
    borderWidth: 1,
    borderRadius: 10,
    padding: 18,
    alignItems: 'center',
  },
  emptyTitle: { color: KwartaColors.textMuted, fontSize: 14, fontWeight: '600' },
});
