import { useRouter } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LedgerRow } from '@/src/components/LedgerRow';
import { CalendarDateField } from '@/src/components/CalendarDateField';
import { TaliInsights } from '@/src/components/TaliInsights';
import { useFinancialOverview } from '@/src/store/useFinancialOverview';
import { WalletCard } from '@/src/components/WalletCard';
import { type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';
import { groupLedgerEntries } from '@/src/domain/ledger';
import { TransactionTotals } from '@/src/components/TransactionTotals';
import { formatMonthLabel, toLocalDateKey } from '@/src/domain/summary';
import { formatCalendarDate } from '@/src/domain/calendar';
import { getBudgetLimits } from '@/src/domain/budget';
import { getPurchaseAllowance } from '@/src/domain/purchaseCheck';
import { getSummaryRange, shiftSummaryRange } from '@/src/domain/summaryPeriod';
import type { SummaryPeriod } from '@/src/domain/summaryPeriod';
import { isSampleExpense } from '@/src/domain/wallet';
import { useKwartaStore } from '@/src/store/useKwartaStore';

const ledgerPeriods = [{ key: 'all', label: 'All dates' }, { key: 'daily', label: 'Daily' }, { key: 'weekly', label: 'Weekly' }, { key: 'monthly', label: 'Monthly' }] as const;

const filters = [
  { value: 'all', label: 'All types' },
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
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const expenses = useKwartaStore((state) => state.expenses);
  const income = useKwartaStore((state) => state.income);
  const categories = useKwartaStore((state) => state.categories);
  const { totals, plan, settings, advisories, includesSamples, availableBalance, now } = useFinancialOverview();
  const { currency } = settings;
  const currencyIncrement = currency === 'JPY' ? 100 : 1;
  const dailyBudget = getBudgetLimits(settings).daily ?? 0;
  const purchaseAllowance = plan
    ? getPurchaseAllowance(plan.dynamicDailyBudget, plan.spentToday, dailyBudget, plan.budget.todayAllowance)
    : null;
  const remainingToday = purchaseAllowance && (purchaseAllowance.overspentToday > 0
    ? -purchaseAllowance.overspentToday
    : Math.min(purchaseAllowance.amount, Math.max(0, availableBalance)));
  const leftToSpendToday = remainingToday === null ? null : Math.floor(remainingToday / currencyIncrement) * currencyIncrement;
  const [recordPeriod, setRecordPeriod] = useState<SummaryPeriod | 'all'>('monthly');
  const [recordDate, setRecordDate] = useState<string | null>(null);
  const currentDate = recordDate ?? toLocalDateKey(now);
  const monitoringStart = recordPeriod !== 'all' ? settings.budgetStartDate : null;
  const pickMonth = recordPeriod === 'monthly' && (!monitoringStart || monitoringStart.endsWith('-01'));
  const periodRange = recordPeriod === 'all' ? null : getSummaryRange(currentDate, recordPeriod, monitoringStart);
  const activeCategory = useKwartaStore((state) => state.activeCategoryFilter);
  const setActiveCategory = useKwartaStore((state) => state.setActiveCategoryFilter);
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('all');
  const [openFilter, setOpenFilter] = useState<'date' | 'type' | 'category' | null>(null);

  function inRange(date: string) {
    return !periodRange || (date >= periodRange.start && date <= periodRange.end);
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

  const dateLabel = !periodRange ? 'All dates' : pickMonth ? formatMonthLabel(periodRange.start.slice(0, 7))
    : recordPeriod === 'daily' ? formatCalendarDate(currentDate)
      : formatCalendarDate(periodRange.start) + ' – ' + formatCalendarDate(periodRange.end);

  function selectCategory(id: string | null) {
    setActiveCategory(id);
    setOpenFilter(null);
  }

  function filterPicker(key: NonNullable<typeof openFilter>, label: string, value: string, icon?: ReactNode) {
    const expanded = openFilter === key;
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label + ': ' + value} accessibilityState={{ expanded }}
        onPress={() => setOpenFilter(expanded ? null : key)} style={[styles.filter, styles.picker, expanded && styles.selected]}>
        {icon}
        <Text style={styles.pickerLabel}>{value}</Text>
        <ChevronDown size={15} color={colors.earnings} />
      </Pressable>
    );
  }

  function filterOption(label: string, selected: boolean, onPress: () => void, key = label) {
    return (
      <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
        style={[styles.filter, selected && styles.selected]}>
        <Text style={[styles.filterLabel, selected && styles.selectedLabel]}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <WalletCard currency={currency} balanceCentavos={totals.balance} leftToSpendTodayCentavos={leftToSpendToday} />

      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={() => { setFilter('all'); router.push('/add-income'); }} style={[styles.action, styles.primary]}>
          <ArrowDownLeft size={18} color={colors.text} />
          <Text style={[styles.actionLabel, styles.primaryLabel]}>Add money</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => { setFilter('all'); router.push('/add-expense'); }} style={[styles.action, styles.expenseAction]}>
          <ArrowUpRight size={18} color={colors.onPrimary} />
          <Text style={[styles.actionLabel, styles.expenseAmount]}>Add expense</Text>
        </Pressable>
      </View>

      <TaliInsights advisories={advisories} plan={plan} currency={currency} includesSamples={includesSamples}
        availableBalance={availableBalance} purchaseAllowance={purchaseAllowance} dailyBudget={dailyBudget}
        budgetStartsOn={settings.budgetCentavos > 0 ? settings.budgetStartDate : undefined}
        onOpenBudget={settings.budgetCentavos <= 0 ? () => router.push('/(tabs)/settings') : undefined} />

      <View style={styles.ledgerHeader}>
        <Text accessibilityRole="header" style={styles.heading}>Cash Flow</Text>
        <Text style={styles.month}>Totals</Text>
      </View>
      <TransactionTotals earned={totals.earned} spent={totals.spent} currency={currency} />

      <View style={styles.ledgerHeader}>
        <Text accessibilityRole="header" style={styles.recordsHeading}>Transactions</Text>
      </View>
      <View style={styles.filters}>
        {filterPicker('date', 'Date', dateLabel, <CalendarDays size={15} color={colors.earnings} />)}
        {filterPicker('type', 'Type', filters.find(({ value }) => value === filter)?.label ?? 'All types')}
        {filter === 'expense' ? filterPicker('category', 'Category', activeCategory ? categoryMap.get(activeCategory)?.name ?? 'All categories' : 'All categories') : null}
      </View>
      {openFilter === 'date' ? (
        <View style={styles.filterPanel}>
          <View style={styles.filters}>
            {ledgerPeriods.map(({ key, label }) => filterOption(label, recordPeriod === key, () => {
              setRecordPeriod(key);
              if (key === 'all') setOpenFilter(null);
            }, key))}
          </View>
          {recordPeriod !== 'all' && periodRange ? (
            <View style={styles.monthControl}>
              <Pressable accessibilityRole="button" accessibilityLabel="Previous transaction period"
                onPress={() => setRecordDate(shiftSummaryRange(currentDate, recordPeriod, -1, monitoringStart))} style={styles.monthButton}>
                <ChevronLeft size={18} color={colors.text} />
              </Pressable>
              <CalendarDateField label={pickMonth ? 'Choose transaction month' : recordPeriod === 'monthly' ? 'Choose a day in the monthly cycle' : recordPeriod === 'weekly' ? 'Choose a day in the transaction week' : 'Choose transaction day'}
                value={currentDate} selectMonth={pickMonth} onChange={setRecordDate}
                displayLabel={dateLabel} />
              <Pressable accessibilityRole="button" accessibilityLabel="Next transaction period"
                onPress={() => setRecordDate(shiftSummaryRange(currentDate, recordPeriod, 1, monitoringStart))} style={styles.monthButton}>
                <ChevronRight size={18} color={colors.text} />
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}
      {openFilter === 'type' ? (
        <View style={[styles.filterPanel, styles.filters]}>
          {filters.map(({ value, label }) => filterOption(label, filter === value, () => {
            setFilter(value);
            setOpenFilter(null);
          }, value))}
        </View>
      ) : null}
      {openFilter === 'category' && filter === 'expense' ? (
        <View style={[styles.filterPanel, styles.filters]}>
          {filterOption('All categories', !activeCategory, () => selectCategory(null))}
          {categories.filter(({ id, isArchived }) => !isArchived || id === activeCategory)
            .map(({ id, name }) => filterOption(name, id === activeCategory, () => selectCategory(id), id))}
        </View>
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

const createStyles = (colors: ThemeColors) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: {
    width: '100%' as const,
    maxWidth: 620,
    alignSelf: 'center' as const,
    paddingTop: 8,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 12,
  },
  actions: { flexDirection: 'row' as const, gap: 8, marginTop: 4, marginBottom: 12 },
  action: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  primary: { backgroundColor: colors.surface, borderColor: colors.border },
  expenseAction: { backgroundColor: colors.primary, borderColor: colors.primary },
  actionLabel: { flexShrink: 1, color: colors.text, fontSize: 14, fontWeight: '700' as const },
  primaryLabel: { color: colors.text },
  ledgerHeader: {
    marginTop: 10,
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
  },
  heading: { color: colors.text, fontSize: 25, letterSpacing: -0.7, fontWeight: '800' as const },
  recordsHeading: { color: colors.text, fontSize: 17, fontWeight: '800' as const },
  monthControl: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
  },
  monthButton: { width: 44, height: 44, alignItems: 'center' as const, justifyContent: 'center' as const },
  month: { color: colors.textMuted, fontSize: 13, fontWeight: '700' as const },
  expenseAmount: { color: colors.onPrimary },
  filters: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 6 },
  filter: {
    minHeight: 44,
    justifyContent: 'center' as const,
    paddingHorizontal: 12,
    backgroundColor: colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selected: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  filterLabel: { color: colors.textMuted, fontSize: 13, fontWeight: '600' as const },
  selectedLabel: { color: colors.primaryDark, fontWeight: '800' as const },
  picker: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6, maxWidth: '100%' as const },
  pickerLabel: { flexShrink: 1, color: colors.earnings, fontSize: 13, fontWeight: '700' as const },
  filterPanel: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 8, gap: 8 },
  group: { gap: 6 },
  date: { color: colors.textMuted, fontSize: 13, fontWeight: '700' as const, marginLeft: 2 },
  rows: { borderRadius: 10, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' as const },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  empty: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    padding: 18,
    alignItems: 'center' as const,
  },
  emptyTitle: { color: colors.textMuted, fontSize: 14, fontWeight: '600' as const },
});
