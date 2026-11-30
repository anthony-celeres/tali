import { Text, View } from 'react-native';

import { type ThemeColors, useThemedStyles } from '@/src/constants/theme';
import { formatCentavos } from '@/src/domain/money';
import type { CurrencyCode } from '@/src/domain/types';

export function TransactionTotals({ earned, spent, currency }: { earned: number; spent: number; currency: CurrencyCode }) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.totals}>
      <View style={styles.metric}>
        <Text style={styles.caption}>Earnings</Text>
        <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.metricAmount, styles.earningsAmount]}>{formatCentavos(earned, currency)}</Text>
      </View>
      <View style={styles.metricDivider} />
      <View style={styles.metric}>
        <Text style={styles.caption}>Expenses</Text>
        <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.metricAmount, styles.expenseAmount]}>{formatCentavos(spent, currency)}</Text>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  totals: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: 'row' as const,
    overflow: 'hidden' as const,
  },
  metric: { flex: 1, minWidth: 0, padding: 13, gap: 4 },
  metricDivider: { width: 1, backgroundColor: colors.border },
  caption: { color: colors.textMuted, fontSize: 13, fontWeight: '600' as const },
  metricAmount: { color: colors.text, fontSize: 21, fontWeight: '800' as const, fontVariant: ['tabular-nums' as const] },
  earningsAmount: { color: colors.earnings },
  expenseAmount: { color: colors.destructive },
});
