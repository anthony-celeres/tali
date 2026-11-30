import { Text, View } from 'react-native';

import { type ThemeColors, useThemedStyles } from '@/src/constants/theme';
import { formatCentavos } from '@/src/domain/money';
import type { CurrencyCode } from '@/src/domain/types';

export function WalletCard({ currency, balanceCentavos, leftToSpendTodayCentavos }: {
  currency: CurrencyCode;
  balanceCentavos: number;
  leftToSpendTodayCentavos: number | null;
}) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Balance</Text>
      <Text adjustsFontSizeToFit numberOfLines={1} accessibilityLiveRegion="polite"
        style={[styles.amount, balanceCentavos < 0 && styles.negative]}>
        {formatCentavos(balanceCentavos, currency)}
      </Text>
      <View style={styles.spendingRow} accessibilityLiveRegion="polite">
        <Text style={styles.label}>Left to spend today</Text>
        <Text style={[styles.spendingAmount, leftToSpendTodayCentavos !== null && leftToSpendTodayCentavos < 0 && styles.negative]}>
          {leftToSpendTodayCentavos === null ? 'No active budget' : formatCentavos(leftToSpendTodayCentavos, currency)}
        </Text>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  card: {
    backgroundColor: colors.walletBg,
    borderRadius: 16,
    padding: 20,
    gap: 8,
  },
  label: { color: colors.walletLabel, fontSize: 14, fontWeight: '600' as const },
  amount: {
    color: colors.walletText,
    fontSize: 38,
    letterSpacing: -1.5,
    fontWeight: '800' as const,
    fontVariant: ['tabular-nums' as const],
  },
  spendingRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'baseline' as const,
    gap: 4,
    paddingTop: 10,
    marginTop: 2,
    borderTopWidth: 0.5,
    borderTopColor: colors.walletBorder,
  },
  spendingAmount: { color: colors.walletPositive, fontSize: 14, fontWeight: '700' as const, fontVariant: ['tabular-nums' as const] },
  negative: { color: colors.walletNegative },
});
