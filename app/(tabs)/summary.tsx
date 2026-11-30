import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { TransactionTotals } from '@/src/components/TransactionTotals';
import { BudgetProgressCard } from '@/src/components/BudgetProgressCard';
import { CategoryIcon } from '@/src/components/CategoryIcon';
import { CalendarDateField } from '@/src/components/CalendarDateField';
import { getBudgetLimits } from '@/src/domain/budget';
import { daysBetween, formatCalendarDate } from '@/src/domain/calendar';
import { DonutChart } from '@/src/components/DonutChart';
import { categoryChartShade, type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';
import { formatCentavos } from '@/src/domain/money';
import { computeTransactionTotals, isSampleExpense } from '@/src/domain/wallet';
import {
  computeCategoryBreakdown,
  formatMonthLabel,
  toLocalDateKey,
} from '@/src/domain/summary';
import { getBudgetForSummary, getSummaryRange, shiftSummaryRange } from '@/src/domain/summaryPeriod';
import type { SummaryPeriod } from '@/src/domain/summaryPeriod';
import { useFinancialOverview } from '@/src/store/useFinancialOverview';
import { useKwartaStore } from '@/src/store/useKwartaStore';

const periods = [
  { key: 'all', label: 'All' },
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
] as const;

export default function SummaryScreen() {
  const { colors, isDark } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const expenses = useKwartaStore((state) => state.expenses);
  const income = useKwartaStore((state) => state.income);
  const categories = useKwartaStore((state) => state.categories);
  const { now, settings } = useFinancialOverview();
  const today = toLocalDateKey(now);
  const [period, setPeriod] = useState<SummaryPeriod | 'all'>('monthly');
  const [anchor, setAnchor] = useState<string | null>(null);
  const monitoringStart = period !== 'all' ? settings.budgetStartDate : null;
  const pickMonth = period === 'monthly' && (!monitoringStart || monitoringStart.endsWith('-01'));
  const range = period === 'all' ? null : getSummaryRange(anchor ?? today, period, monitoringStart);
  const periodName = periods.find((item) => item.key === period)?.label ?? 'Monthly';
  const dateLabel = !range ? 'All dates' : pickMonth
    ? formatMonthLabel(range.start.slice(0, 7))
    : range.start === range.end
      ? formatCalendarDate(range.start)
      : `${formatCalendarDate(range.start)} – ${formatCalendarDate(range.end)}`;
  const inPeriod = (date: string) => !range || (date >= range.start && date <= range.end);
  const chartExpenses = range ? expenses.filter((item) => inPeriod(item.spentAt)) : expenses;
  const earnings = range ? income.filter((item) => inPeriod(item.receivedAt)) : income;
  const { balance, earned, spent: chartTotal } = computeTransactionTotals(chartExpenses, earnings);
  const breakdown = computeCategoryBreakdown(chartExpenses, categories);
  const budget = period !== 'all' && range ? getBudgetForSummary(settings, range.start, range.end, period) : null;
  const budgetExpenses = budget ? chartExpenses.filter((item) => item.spentAt >= budget.coveredStart) : [];
  const through = range && range.end < today ? range.end : today;
  const elapsed = budget && through >= budget.coveredStart ? daysBetween(budget.coveredStart, through) + 1 : 0;
  const dailyAverage = elapsed ? budgetExpenses.reduce((sum, expense) => expense.spentAt <= through ? sum + expense.amountCentavos : sum, 0) / elapsed : 0;
  const money = (value: number) => formatCentavos(value, settings.currency);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.controls}>
        <View style={styles.segmented}>
          {periods.map(({ key, label }) => (
            <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: key === period }}
              onPress={() => setPeriod(key)} style={[styles.segment, key === period && styles.segmentActive]}>
              <Text style={[styles.segmentText, key === period && styles.segmentTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {period !== 'all' ? <View style={styles.monthSwitcher}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Previous ${periodName.toLowerCase()} period`} style={styles.navBtn}
            onPress={() => setAnchor(shiftSummaryRange(anchor ?? today, period, -1, monitoringStart))}><ChevronLeft size={20} color={colors.text} /></Pressable>
          <CalendarDateField label={pickMonth ? 'Choose month' : period === 'monthly' ? 'Choose any day in the monthly cycle' : period === 'weekly' ? 'Choose any day in the week' : 'Choose day'}
            value={anchor ?? today} displayLabel={dateLabel} selectMonth={pickMonth} onChange={setAnchor} />
          <Pressable accessibilityRole="button" accessibilityLabel={`Next ${periodName.toLowerCase()} period`} style={styles.navBtn}
            onPress={() => setAnchor(shiftSummaryRange(anchor ?? today, period, 1, monitoringStart))}><ChevronRight size={20} color={colors.text} /></Pressable>
        </View> : null}
      </View>

      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{period === 'all' ? 'All-Time Cash Flow' : `${periodName} Cash Flow`}</Text>
        <TransactionTotals earned={earned} spent={chartTotal} currency={settings.currency} />
        <View style={styles.net}>
          <Text style={styles.breakdownName}>Net change</Text>
          <Text style={[styles.breakdownAmount, balance < 0 && styles.expenseText]}>{money(balance)}</Text>
        </View>
      </View>

      {/* Donut Chart Card */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Category Breakdown</Text>
        {chartExpenses.some(isSampleExpense) ? <Text style={styles.emptyText}>Includes sample expenses.</Text> : null}
        {breakdown.length === 0 ? (
          <Text style={styles.emptyText}>{period === 'all' ? 'No expenses recorded yet.' : 'No expenses recorded for this period.'}</Text>
        ) : (
          <>
            <View style={styles.chartWrap}>
              <DonutChart
                items={breakdown}
                totalCentavos={chartTotal}
                currency={settings.currency}
              />
            </View>
            <View style={styles.breakdownList}>
              {breakdown.map((item, index) => (
                <View key={item.categoryId} style={styles.breakdownRow}>
                  <CategoryIcon icon={item.icon} size={16} badgeSize={34} />
                  <View style={styles.breakdownMiddle}>
                    <View style={styles.breakdownHeader}>
                      <Text style={styles.breakdownName}>{item.categoryName}</Text>
                      <Text style={styles.breakdownAmount}>
                        {formatCentavos(item.totalCentavos, settings.currency)}
                      </Text>
                    </View>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          { width: `${Math.min(100, item.percentage)}%`, backgroundColor: categoryChartShade(index, isDark) },
                        ]}
                      />
                    </View>
                    <Text style={styles.breakdownMeta}>
                      {item.percentage}% • {item.count} {item.count === 1 ? 'entry' : 'entries'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </View>
      {budget ? (
        <>
          <BudgetProgressCard spentCentavos={budgetExpenses.reduce((sum, expense) => sum + expense.amountCentavos, 0)} budgetCentavos={budget.budgetCentavos}
            dailyAverageCentavos={dailyAverage} currency={settings.currency} prorated={budget.prorated}
            periodLabel={`${periodName} budget cycle`} />
        </>
      ) : range ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Budget</Text>
          <Text style={styles.emptyText}>{settings.budgetCentavos <= 0 ? 'Configure a budget in Settings to see budget progress.'
            : settings.budgetStartDate && settings.budgetStartDate > range.end ? 'Monitoring starts ' + formatCalendarDate(settings.budgetStartDate) + '.' : 'No budget for this period.'}</Text>
        </View>
      ) : null}

    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    alignSelf: 'center' as const,
    maxWidth: 620,
    width: '100%' as const,
    gap: 14,
  },
  controls: { gap: 8 },
  segmented: { flexDirection: 'row' as const, gap: 4, padding: 4, borderRadius: 12, backgroundColor: colors.surfaceAlt },
  segment: { flex: 1, minHeight: 44, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 9 },
  segmentActive: { backgroundColor: colors.earningsBg },
  segmentText: { color: colors.text, fontSize: 14, fontWeight: '700' as const },
  segmentTextActive: { color: colors.onEarnings },
  expenseText: { color: colors.destructive },
  net: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    gap: 8,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 12,
  },
  monthSwitcher: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  navBtn: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
  },
  chartWrap: {
    paddingVertical: 6,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center' as const,
    paddingVertical: 20,
  },
  breakdownList: {
    gap: 14,
  },
  breakdownRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  breakdownMiddle: {
    flex: 1,
    gap: 5,
  },
  breakdownHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
  },
  breakdownName: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.text,
  },
  breakdownAmount: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.text,
  },
  barTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden' as const,
  },
  barFill: {
    height: '100%' as const,
    borderRadius: 999,
  },
  breakdownMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
