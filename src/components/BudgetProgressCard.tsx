import React from 'react';
import { Text, View } from 'react-native';

import { type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';
import { computeBudgetStatus } from '@/src/domain/budget';
import { formatCentavos } from '@/src/domain/money';
import type { CurrencyCode } from '@/src/domain/types';

interface BudgetProgressCardProps {
  spentCentavos: number;
  budgetCentavos: number;
  dailyAverageCentavos: number;
  currency: CurrencyCode;
  periodLabel: string;
  prorated?: boolean;
}

export function BudgetProgressCard({
  spentCentavos,
  budgetCentavos,
  dailyAverageCentavos,
  currency,
  periodLabel,
  prorated,
}: BudgetProgressCardProps) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const status = computeBudgetStatus(budgetCentavos, spentCentavos);
  const percentage = Math.round(status.utilizationRatio * 100);
  const progress = Math.min(100, status.utilizationRatio * 100);
  const money = (value: number) => formatCentavos(value, currency);
  const accent = status.isOverBudget ? colors.destructive : colors.primary;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text accessibilityRole="header" style={styles.title}>{periodLabel}</Text>
        {budgetCentavos > 0 ? (
          <Text style={[styles.value, status.isOverBudget && styles.over]}>{percentage}% used</Text>
        ) : null}
      </View>

      <View style={styles.row}>
        <View style={styles.metric}>
          <Text style={styles.label}>Spent so far</Text>
          <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.amount, status.isOverBudget && styles.over]}>{money(spentCentavos)}</Text>
        </View>
        <View style={[styles.metric, styles.average]}>
          <Text style={styles.label}>Daily average</Text>
          <Text adjustsFontSizeToFit numberOfLines={1} style={styles.value}>{money(dailyAverageCentavos)}</Text>
        </View>
      </View>

      {budgetCentavos > 0 ? (
        <>
          <View accessibilityRole="progressbar" accessibilityLabel="Budget used"
            accessibilityValue={{ min: 0, max: 100, now: Math.min(100, percentage), text: `${percentage}% used` }} style={styles.track}>
            <View style={[styles.fill, { width: `${progress}%`, backgroundColor: accent }]} />
          </View>
          <View style={[styles.row, styles.footer]}>
            <View style={styles.metric}>
              <Text style={styles.label}>{prorated ? 'Budget for this period' : 'Budget limit'}</Text>
              <Text style={styles.value}>{money(budgetCentavos)}</Text>
            </View>
            <View style={[styles.metric, styles.alignRight]}>
              <Text style={styles.label}>{status.isOverBudget ? 'Over budget' : 'Budget remaining'}</Text>
              <Text style={[styles.value, status.isOverBudget && styles.over]}>{money(Math.abs(status.remainingCentavos))}</Text>
            </View>
          </View>
        </>
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, gap: 14 },
  title: { color: colors.text, fontSize: 16, fontWeight: '700' as const },
  row: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'flex-end' as const, gap: 12 },
  metric: { flex: 1, minWidth: 0, gap: 4 },
  average: { alignItems: 'flex-end' as const, flex: 0.75 },
  alignRight: { alignItems: 'flex-end' as const },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: '600' as const },
  amount: { color: colors.text, fontSize: 30, fontWeight: '800' as const, letterSpacing: -0.6, fontVariant: ['tabular-nums' as const] },
  value: { color: colors.text, fontSize: 15, fontWeight: '700' as const, fontVariant: ['tabular-nums' as const] },
  over: { color: colors.destructive },
  track: { height: 8, borderRadius: 999, backgroundColor: colors.surfaceAlt, overflow: 'hidden' as const },
  fill: { height: '100%' as const, borderRadius: 999 },
  footer: { alignItems: 'flex-start' as const },
});
