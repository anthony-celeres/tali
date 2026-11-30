import { Text, View } from 'react-native';

import { type ThemeColors, useThemedStyles } from '@/src/constants/theme';
import { hasForecastHistory } from '@/src/domain/advisory';
import type { computeFinancialPlan } from '@/src/domain/financialPlan';
import { formatCentavos } from '@/src/domain/money';
import { formatCalendarDate } from '@/src/domain/calendar';
import type { CurrencyCode } from '@/src/domain/types';

export function FinancialPlanCard({ plan, currency }: {
  plan: NonNullable<ReturnType<typeof computeFinancialPlan>>;
  currency: CurrencyCode;
}) {
  const styles = useThemedStyles(createStyles);
  const { budget, forecast, daysRemaining } = plan;
  const money = (amount: number) => formatCentavos(Math.round(amount), currency);
  const date = (key: string | null) => key ? formatCalendarDate(key) : 'Not projected this cycle';
  const canForecast = hasForecastHistory(plan);
  const detail = (label: string, value: string) => (
    <View style={styles.row} key={label}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );

  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>{plan.period[0].toUpperCase() + plan.period.slice(1)} spending plan</Text>
      <Text style={styles.label}>{formatCalendarDate(plan.cycle.start)} – {formatCalendarDate(plan.cycle.end)}</Text>
      {detail('Cycle expenses', money(plan.cycleSpent))}
      {detail('Budget used', `${Math.round(budget.utilization * 100)}%`)}
      {detail('Days remaining after today', String(daysRemaining))}
      {detail('Initial daily allowance', money(budget.initialDaily))}
      {detail('Cycle budget remaining', money(budget.remaining))}
      {detail('Affordable spending left today', money(plan.affordableToday))}
      {budget.adjustedDaily !== null ? detail('Adjusted daily allowance', money(budget.adjustedDaily)) : null}
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.title}>Cycle-end forecast</Text>
        <Text style={styles.label}>Estimates use recorded spending and exclude future earnings.</Text>
        {detail('Average daily spending', money(plan.averageDaily))}
        {forecast && canForecast ? (
          <>
            {detail('Projected expenses', money(forecast.projectedExpenses))}
            {detail('Projected remaining balance', money(forecast.projectedBalance))}
            {detail('Estimated shortage', money(plan.shortage ?? 0))}
          </>
        ) : <Text style={styles.label}>{daysRemaining ? 'Record spending on at least two days for a projection.' : 'This cycle ends today.'}</Text>}
        {(canForecast || budget.remaining <= 0) ? detail('Budget exhaustion', date(plan.budgetExhaustion)) : null}
        {(canForecast || plan.balance <= 0) ? detail('Funds depletion', date(plan.balanceDepletion)) : null}
        {plan.dailyFundsLimit !== null ? detail(
          'Daily limit to make funds last',
          money(currency === 'JPY' ? Math.floor(plan.dailyFundsLimit / 100) * 100 : plan.dailyFundsLimit)
        ) : null}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 16, gap: 9 },
  section: { borderTopWidth: 1, borderColor: colors.border, marginTop: 5, paddingTop: 12, gap: 9 },
  title: { color: colors.text, fontSize: 16, fontWeight: '700' as const },
  row: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, flexWrap: 'wrap' as const, columnGap: 12, rowGap: 2 },
  label: { color: colors.textMuted, fontSize: 13, lineHeight: 19, flexShrink: 1 },
  value: { color: colors.text, fontSize: 13, fontWeight: '700' as const, fontVariant: ['tabular-nums' as const] },
});
