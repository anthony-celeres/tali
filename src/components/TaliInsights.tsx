import { ArrowRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { KwartaColors } from '@/src/constants/theme';
import type { Advisory } from '@/src/domain/advisory';
import { formatCalendarDate } from '@/src/domain/calendar';
import type { computeFinancialPlan } from '@/src/domain/financialPlan';
import { formatCentavos, getCurrencySymbol } from '@/src/domain/money';
import { checkPurchase, projectPurchase } from '@/src/domain/purchaseCheck';
import type { getPurchaseAllowance } from '@/src/domain/purchaseCheck';
import type { CurrencyCode } from '@/src/domain/types';
import { parseWalletAmount } from '@/src/domain/wallet';
import { TaliMark } from './TaliMark';

const shortfallDescriptions = {
  cash: 'you’d run short of available cash',
  budget: 'you’d exceed your cycle budget',
  both: 'you’d run short of available cash and exceed your cycle budget',
};

export function TaliInsights({ advisories, plan, currency, includesSamples, availableBalance, purchaseAllowance, dailyBudget, onOpenBudget }: {
  advisories: Advisory[];
  plan: ReturnType<typeof computeFinancialPlan>;
  currency: CurrencyCode;
  includesSamples: boolean;
  availableBalance: number;
  purchaseAllowance: ReturnType<typeof getPurchaseAllowance> | null;
  dailyBudget: number;
  onOpenBudget?: () => void;
}) {
  const [amountText, setAmountText] = useState('');
  const [checked, setChecked] = useState(false);
  const [primary] = advisories;
  if (!primary) return null;
  const whole = currency === 'JPY';
  const amount = parseWalletAmount(amountText, whole ? 0 : 2);
  const unit = whole ? 100 : 1;
  const allowance = purchaseAllowance ? Math.floor(purchaseAllowance.amount / unit) * unit : undefined;
  const limitLabel = purchaseAllowance?.dailyRemaining != null
    ? 'what’s left of your set Daily Budget today'
    : 'your Dynamic Daily Budget';
  const check = checked && amount ? checkPurchase(amount, Math.floor(availableBalance / unit) * unit, allowance) : null;
  const projection = check && check.result !== 'funds' && plan && amount
    ? projectPurchase(amount, availableBalance, plan.budget.remaining, plan.daysRemaining, plan.cycle.end, plan.spentToday)
    : null;
  const money = (value: number) => formatCentavos(value, currency);
  const overDailyBudget = projection && dailyBudget > 0 ? Math.max(0, projection.dailyPace - dailyBudget) : 0;
  const purchaseAdvice = check?.result === 'funds'
    ? `Whoa, you’re ${money(check.difference)} short for this one! Better hold off or find a cheaper option.`
    : check?.result === 'allowance'
      ? `This purchase is ${money(check.difference)} above ${limitLabel} (${money(check.comfortableLimit)}).`
      : check?.result === 'fits'
        ? `This fits within ${plan ? limitLabel : 'your available balance'}.`
        : null;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <TaliMark size={36} />
        <View>
          <Text accessibilityRole="header" style={styles.heading}>Tali Insights</Text>
          <Text style={styles.caption}>Your spending check-in</Text>
        </View>
      </View>
      {includesSamples ? <Text style={styles.body}>Includes sample transactions. These insights are for demonstration.</Text> : null}
      <View style={styles.insight} accessibilityLiveRegion="polite">
        <Text style={[styles.title, primary.warning && styles.warning]}>{primary.title}</Text>
        <Text style={styles.body}>{primary.message}</Text>
        {onOpenBudget && primary.id === 'setup' ? (
          <Pressable accessibilityRole="button" onPress={onOpenBudget} style={styles.toggle}>
            <Text style={styles.action}>Open Budget settings</Text><ArrowRight size={16} color={KwartaColors.earnings} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.purchaseForm}>
        <Text style={styles.caption}>Can I spend this?</Text>
        <View style={styles.purchaseRow}>
          <Text style={styles.action}>{getCurrencySymbol(currency)}</Text>
          <TextInput accessibilityLabel="Purchase amount" keyboardType={whole ? 'number-pad' : 'decimal-pad'}
            placeholder={whole ? '0' : '0.00'} placeholderTextColor={KwartaColors.textMuted} value={amountText}
            onChangeText={(value) => { setAmountText(value); setChecked(false); }} onSubmitEditing={() => setChecked(true)} style={styles.purchaseInput} />
          <Pressable accessibilityRole="button" onPress={() => setChecked(true)} style={styles.checkButton}>
            <Text style={styles.checkLabel}>Check</Text>
          </Pressable>
        </View>
        {checked ? (
          <View style={styles.insight} accessibilityLiveRegion="polite">
            <Text style={styles.action}>{purchaseAdvice ?? 'Enter an amount greater than zero.'}</Text>
            {projection && plan ? (
              <>
                <Text style={styles.body}>After this purchase, your Dynamic Daily Budget would be {money(Math.floor(projection.adjustedDailyBudget / unit) * unit)} per day.</Text>
                <Text style={styles.body}>
                  {`This purchase would bring today’s spending to ${money(projection.dailyPace)}${overDailyBudget > 0 ? `, ${money(overDailyBudget)} over your daily limit` : ''}.`}
                </Text>
                <Text style={styles.body}>{projection.shortfall?.isToday
                  ? `With this purchase, ${shortfallDescriptions[projection.shortfall.cause]} today (${formatCalendarDate(projection.shortfall.date)}).`
                  : `If you make this purchase and spend ${money(projection.dailyPace)} every day after today, ${projection.shortfall
                    ? `${shortfallDescriptions[projection.shortfall.cause]} on ${formatCalendarDate(projection.shortfall.date)}.`
                    : `no shortfall is projected through ${formatCalendarDate(plan.cycle.end)}.`}`}</Text>
              </>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: KwartaColors.surface, borderColor: KwartaColors.border, borderWidth: 1, borderRadius: 16, padding: 14, gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heading: { color: KwartaColors.text, fontSize: 17, fontWeight: '800' },
  caption: { color: KwartaColors.textMuted, fontSize: 12, fontWeight: '600' },
  insight: { gap: 4 },
  secondary: { gap: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: KwartaColors.border },
  title: { fontSize: 15, fontWeight: '700', color: KwartaColors.text },
  warning: { color: KwartaColors.destructive },
  body: { color: KwartaColors.textMuted, fontSize: 13, lineHeight: 19 },
  action: { color: KwartaColors.text, fontSize: 13, fontWeight: '600', lineHeight: 19 },
  recommendation: { backgroundColor: KwartaColors.surfaceAlt, borderRadius: 10, gap: 4, padding: 10, marginTop: 5 },
  purchaseButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: KwartaColors.earnings },
  purchaseForm: { gap: 8, paddingVertical: 4 },
  purchaseRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  purchaseInput: { flex: 1, minWidth: 0, minHeight: 44, color: KwartaColors.text, borderWidth: 1, borderColor: KwartaColors.border, borderRadius: 8, paddingHorizontal: 10 },
  checkButton: { minHeight: 44, justifyContent: 'center', backgroundColor: KwartaColors.earnings, borderRadius: 8, paddingHorizontal: 14 },
  checkLabel: { color: KwartaColors.surface, fontWeight: '700' },
  toggle: { minHeight: 44, flexDirection: 'row', gap: 6, alignItems: 'center', alignSelf: 'flex-start' },
});
