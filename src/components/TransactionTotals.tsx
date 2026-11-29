import { StyleSheet, Text, View } from 'react-native';

import { KwartaColors } from '@/src/constants/theme';
import { formatCentavos } from '@/src/domain/money';
import type { CurrencyCode } from '@/src/domain/types';

export function TransactionTotals({ earned, spent, currency }: { earned: number; spent: number; currency: CurrencyCode }) {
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

const styles = StyleSheet.create({
  totals: {
    borderColor: KwartaColors.border,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  metric: { flex: 1, minWidth: 0, padding: 13, gap: 4 },
  metricDivider: { width: 1, backgroundColor: KwartaColors.border },
  caption: { color: KwartaColors.textMuted, fontSize: 13, fontWeight: '600' },
  metricAmount: { color: KwartaColors.text, fontSize: 21, fontWeight: '800', fontVariant: ['tabular-nums'] },
  earningsAmount: { color: KwartaColors.earnings },
  expenseAmount: { color: KwartaColors.destructive },
});
