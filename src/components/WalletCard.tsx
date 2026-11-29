import { StyleSheet, Text, View } from 'react-native';

import { KwartaColors } from '@/src/constants/theme';
import { formatCentavos } from '@/src/domain/money';
import type { CurrencyCode } from '@/src/domain/types';

export function WalletCard({ currency, balanceCentavos }: { currency: CurrencyCode; balanceCentavos: number }) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>Current Balance</Text>
      <Text adjustsFontSizeToFit numberOfLines={1} accessibilityLiveRegion="polite"
        style={[styles.amount, balanceCentavos < 0 && styles.negative]}>
        {formatCentavos(balanceCentavos, currency)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: KwartaColors.border, borderRadius: 16, padding: 20, gap: 8 },
  label: { color: KwartaColors.textMuted, fontSize: 14, fontWeight: '600' },
  amount: { color: KwartaColors.text, fontSize: 38, letterSpacing: -1.5, fontWeight: '800', fontVariant: ['tabular-nums'] },
  negative: { color: KwartaColors.destructive },
});
