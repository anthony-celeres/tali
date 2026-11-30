import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TransactionTotals } from '@/src/components/TransactionTotals';
import { BudgetProgressCard } from '@/src/components/BudgetProgressCard';
import { CategoryIcon } from '@/src/components/CategoryIcon';
import { CalendarDateField } from '@/src/components/CalendarDateField';
import { getBudgetLimits } from '@/src/domain/budget';
import { daysBetween, formatCalendarDate } from '@/src/domain/calendar';
import { DonutChart } from '@/src/components/DonutChart';
import { categoryChartShade, KwartaColors } from '@/src/constants/theme';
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
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
] as const;

export default function SummaryScreen() {
  const expenses = useKwartaStore((state) => state.expenses);
  const income = useKwartaStore((state) => state.income);
  const categories = useKwartaStore((state) => state.categories);
  const { now, settings } = useFinancialOverview();
  const today = toLocalDateKey(now);
  const [period, setPeriod] = useState<SummaryPeriod>('monthly');
  const [anchor, setAnchor] = useState<string | null>(null);
  const monitoringStart = (getBudgetLimits(settings)[period] ?? 0) > 0 ? settings.budgetStartDate : null;
  const pickMonth = period === 'monthly' && (!monitoringStart || monitoringStart.endsWith('-01'));
  const range = getSummaryRange(anchor ?? today, period, monitoringStart);
  const { start, end } = range;
  const periodName = periods.find((item) => item.key === period)?.label ?? 'Monthly';
  const dateLabel = pickMonth
    ? formatMonthLabel(range.start.slice(0, 7))
    : range.start === range.end
      ? formatCalendarDate(range.start)
      : `${formatCalendarDate(range.start)} – ${formatCalendarDate(range.end)}`;
  const inPeriod = (date: string) => (!start || date >= start) && (!end || date <= end);
  const chartExpenses = expenses.filter((item) => inPeriod(item.spentAt));
  const earnings = income.filter((item) => inPeriod(item.receivedAt));
  const { balance, earned, spent: chartTotal } = computeTransactionTotals(chartExpenses, earnings);
  const breakdown = computeCategoryBreakdown(chartExpenses, categories);
  const budget = getBudgetForSummary(settings, start, end, period);
  const budgetExpenses = budget ? chartExpenses.filter((item) => item.spentAt >= budget.coveredStart) : [];
  const through = end < today ? end : today;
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
        <View style={styles.monthSwitcher}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Previous ${periodName.toLowerCase()} period`} style={styles.navBtn}
            onPress={() => setAnchor(shiftSummaryRange(anchor ?? today, period, -1, monitoringStart))}><ChevronLeft size={20} color={KwartaColors.text} /></Pressable>
          <CalendarDateField label={pickMonth ? 'Choose month' : period === 'monthly' ? 'Choose any day in the monthly cycle' : period === 'weekly' ? 'Choose any day in the week' : 'Choose day'}
            value={anchor ?? today} displayLabel={dateLabel} selectMonth={pickMonth} onChange={setAnchor} />
          <Pressable accessibilityRole="button" accessibilityLabel={`Next ${periodName.toLowerCase()} period`} style={styles.navBtn}
            onPress={() => setAnchor(shiftSummaryRange(anchor ?? today, period, 1, monitoringStart))}><ChevronRight size={20} color={KwartaColors.text} /></Pressable>
        </View>
      </View>

      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{`${periodName} Cash Flow`}</Text>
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
          <Text style={styles.emptyText}>No expenses recorded for this period.</Text>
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
                          { width: `${Math.min(100, item.percentage)}%`, backgroundColor: categoryChartShade(index) },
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
      ) : (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Budget</Text>
          <Text style={styles.emptyText}>{settings.budgetCentavos <= 0 ? 'Configure a budget in Settings to see budget progress.'
            : settings.budgetStartDate && settings.budgetStartDate > end ? 'Monitoring starts ' + formatCalendarDate(settings.budgetStartDate) + '.' : 'No budget for this period.'}</Text>
        </View>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: KwartaColors.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    alignSelf: 'center',
    maxWidth: 620,
    width: '100%',
    gap: 14,
  },
  controls: { gap: 8 },
  segmented: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 12, backgroundColor: KwartaColors.surfaceAlt },
  segment: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  segmentActive: { backgroundColor: KwartaColors.primary },
  segmentText: { color: KwartaColors.text, fontSize: 14, fontWeight: '700' },
  segmentTextActive: { color: KwartaColors.surface },
  expenseText: { color: KwartaColors.destructive },
  net: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, borderTopWidth: 1, borderColor: KwartaColors.border, paddingTop: 12 },
  monthSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: KwartaColors.surface,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: KwartaColors.border,
  },
  navBtn: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: KwartaColors.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: KwartaColors.border,
    gap: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: KwartaColors.text,
  },
  chartWrap: {
    paddingVertical: 6,
  },
  emptyText: {
    fontSize: 14,
    color: KwartaColors.textMuted,
    textAlign: 'center',
    paddingVertical: 20,
  },
  breakdownList: {
    gap: 14,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  breakdownMiddle: {
    flex: 1,
    gap: 5,
  },
  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownName: {
    fontSize: 14,
    fontWeight: '600',
    color: KwartaColors.text,
  },
  breakdownAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: KwartaColors.text,
  },
  barTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: KwartaColors.surfaceAlt,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  breakdownMeta: {
    fontSize: 12,
    color: KwartaColors.textMuted,
  },
});
