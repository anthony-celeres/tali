import { ChevronRight, DollarSign, Euro, JapaneseYen, PhilippinePeso } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { KwartaColors } from '@/src/constants/theme';
import { formatCentavos } from '@/src/domain/money';
import type { CurrencyCode } from '@/src/domain/types';
import { CategoryIcon } from './CategoryIcon';

interface LedgerRowProps {
  kind: 'expense' | 'income';
  title: string;
  detail?: string;
  categoryIcon?: string;
  amountCentavos: number;
  currency: CurrencyCode;
  onPress: () => void;
}

const CURRENCY_ICONS = {
  PHP: PhilippinePeso,
  USD: DollarSign,
  EUR: Euro,
  JPY: JapaneseYen,
  SGD: DollarSign,
} as const;

export function LedgerRow({ kind, title, detail, categoryIcon, amountCentavos, currency, onPress }: LedgerRowProps) {
  const incoming = kind === 'income';
  const amount = formatCentavos(incoming ? amountCentavos : -amountCentavos, currency, { showSign: true });
  const CurrencyIcon = CURRENCY_ICONS[currency] ?? PhilippinePeso;

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        {incoming ? (
          <View style={styles.icon}>
            <CurrencyIcon size={18} color={KwartaColors.earnings} strokeWidth={2.1} />
          </View>
        ) : (
          <CategoryIcon icon={categoryIcon ?? 'circle-ellipsis'} badgeSize={34} />
        )}
        <View style={styles.details}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {detail ? <Text style={styles.detail} numberOfLines={1}>{detail}</Text> : null}
        </View>
        <Text style={[styles.amount, incoming ? styles.earningsAmount : styles.expenseAmount]}>{amount}</Text>
        <ChevronRight size={16} color={KwartaColors.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: KwartaColors.surface },
  main: {
    flex: 1,
    minHeight: 58,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pressed: { backgroundColor: KwartaColors.surfaceAlt },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: KwartaColors.surfaceAlt,
  },
  details: { flex: 1, minWidth: 0 },
  title: { color: KwartaColors.text, fontSize: 14, fontWeight: '700' },
  detail: { color: KwartaColors.textMuted, fontSize: 12, marginTop: 3 },
  amount: { color: KwartaColors.text, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  earningsAmount: { color: KwartaColors.earnings },
  expenseAmount: { color: KwartaColors.destructive },
});
