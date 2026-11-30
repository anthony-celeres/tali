import { ChevronRight, DollarSign, Euro, JapaneseYen, PhilippinePeso } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';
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
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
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
            <CurrencyIcon size={18} color={colors.earnings} strokeWidth={2.1} />
          </View>
        ) : (
          <CategoryIcon icon={categoryIcon ?? 'circle-ellipsis'} badgeSize={34} />
        )}
        <View style={styles.details}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {detail ? <Text style={styles.detail} numberOfLines={1}>{detail}</Text> : null}
        </View>
        <Text style={[styles.amount, incoming ? styles.earningsAmount : styles.expenseAmount]}>{amount}</Text>
        <ChevronRight size={16} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  row: { flexDirection: 'row' as const, alignItems: 'center' as const, backgroundColor: colors.surface },
  main: {
    flex: 1,
    minHeight: 58,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  pressed: { backgroundColor: colors.surfaceAlt },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: colors.surfaceAlt,
  },
  details: { flex: 1, minWidth: 0 },
  title: { color: colors.text, fontSize: 14, fontWeight: '700' as const },
  detail: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  amount: { color: colors.text, fontSize: 14, fontWeight: '700' as const, fontVariant: ['tabular-nums' as const] },
  earningsAmount: { color: colors.earnings },
  expenseAmount: { color: colors.destructive },
});
