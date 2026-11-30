import { ArrowRight, ArrowUp, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';
import { formatCalendarDate } from '@/src/domain/calendar';
import type { computeFinancialPlan } from '@/src/domain/financialPlan';
import { formatCentavos, getCurrencySymbol } from '@/src/domain/money';
import { checkPurchase, projectPurchase } from '@/src/domain/purchaseCheck';
import type { getPurchaseAllowance } from '@/src/domain/purchaseCheck';
import type { CurrencyCode } from '@/src/domain/types';
import { parseWalletAmount } from '@/src/domain/wallet';
import { Dialog } from './Dialog';
import { TaliMark } from './TaliMark';

const shortfallDescriptions = {
  cash: 'run short of available cash',
  budget: 'exceed your cycle budget',
  both: 'run short of cash and exceed your cycle budget',
};

export type AskTaliBudget = {
  plan: ReturnType<typeof computeFinancialPlan>;
  currency: CurrencyCode;
  availableBalance: number;
  purchaseAllowance: ReturnType<typeof getPurchaseAllowance> | null;
  dailyBudget: number;
  includesSamples: boolean;
  budgetStartsOn?: string | null;
};

type Exchange = {
  question: string;
  outcome: ReturnType<typeof checkPurchase>['result'] | 'info';
  advice: string;
  bullets?: string[];
  impact?: { before: string; after: string; today: string; forecast: string };
  snapshot?: {
    amount: string;
    paceNote: string;
    todayValue: string;
    cycleLabel: string;
    cycleValue: string;
  };
};

const DYNAMIC_BUDGET_QUESTION = 'What’s my DDB?';
const EXPLAIN_DYNAMIC_QUESTION = 'What’s a DDB?';

export function AskTali({ onClose, plan, currency, availableBalance, purchaseAllowance, dailyBudget, includesSamples, budgetStartsOn }:
  AskTaliBudget & { onClose: () => void }) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [draft, setDraft] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [amountFocused, setAmountFocused] = useState(false);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const transcript = useRef<ComponentRef<typeof ScrollView>>(null);
  const whole = currency === 'JPY';
  const unit = whole ? 100 : 1;
  const roundDown = (value: number) => Math.floor(value / unit) * unit;
  const money = (value: number) => formatCentavos(value, currency);
  const dynamicBudget = plan ? money(roundDown(plan.dynamicDailyBudget)) : null;

  function explainDynamicBudget() {
    const totalDays = plan ? plan.daysRemaining + 1 : 0;
    const balanceLeft = Math.max(0, roundDown(availableBalance));
    const example = plan && dynamicBudget
      ? `Right now: ${dynamicBudget}/day (${money(balanceLeft)} ÷ ${totalDays} day${totalDays === 1 ? '' : 's'}).`
      : 'Set a budget in Settings to see your live daily target.';
    setExchanges((current) => [
      ...current,
      {
        question: EXPLAIN_DYNAMIC_QUESTION,
        outcome: 'info',
        advice: 'DDB stands for Dynamic Daily Budget — your flexible daily spending target based on your available balance split across the days left in your cycle.',
        bullets: [
          'Spend less today → tomorrow’s target grows',
          'Overspend today → tomorrow’s target adjusts down',
          example,
        ],
      },
    ]);
  }

  function askDynamicBudget() {
    if (!plan || !dynamicBudget) {
      const advice = budgetStartsOn
        ? `Your budget monitoring starts on ${formatCalendarDate(budgetStartsOn)}. Until then, I’ll check purchases against your ${money(roundDown(availableBalance))} balance.`
        : `You don’t have an active budget yet. Set one in Settings to unlock your Dynamic Daily Budget, or enter an amount below to check against your ${money(roundDown(availableBalance))} balance.`;
      setExchanges((current) => [...current, { question: DYNAMIC_BUDGET_QUESTION, outcome: 'info', advice }]);
      return;
    }

    const totalDays = plan.daysRemaining + 1;
    const dayText = `${totalDays} day${totalDays === 1 ? '' : 's'}`;
    const baseline = dailyBudget > 0 ? roundDown(dailyBudget) : roundDown(plan.budget.initialDaily);
    const baselineLabel = dailyBudget > 0 ? 'daily limit' : 'start';
    const diff = roundDown(plan.dynamicDailyBudget) - baseline;
    const absDiff = money(Math.abs(diff));
    const paceNote = diff > 0
      ? `+${absDiff}/day vs ${money(baseline)} ${baselineLabel}`
      : diff < 0
        ? `−${absDiff}/day vs ${money(baseline)} ${baselineLabel}`
        : `Matching your ${money(baseline)} ${baselineLabel}`;

    let advice: string;
    if (plan.spentToday === 0) {
      advice = 'Fresh day — your full daily target is ready to use.';
    } else if (diff > 0) {
      advice = 'Nice pacing! Earlier savings gave you extra daily room.';
    } else if (diff < 0) {
      advice = 'Your daily target trimmed down to keep your cycle on track.';
    } else {
      advice = 'You’re right on your starting daily pace.';
    }

    const remainingFromDynamic = roundDown(plan.dynamicDailyBudget) - roundDown(plan.spentToday);
    const todayValue = remainingFromDynamic >= 0
      ? `${money(roundDown(plan.spentToday))} (${money(remainingFromDynamic)} left)`
      : `${money(roundDown(plan.spentToday))} (${money(Math.abs(remainingFromDynamic))} over)`;

    const balanceLeft = Math.max(0, roundDown(availableBalance));

    setExchanges((current) => [
      ...current,
      {
        question: DYNAMIC_BUDGET_QUESTION,
        outcome: 'info',
        advice,
        snapshot: {
          amount: `${dynamicBudget} / day`,
          paceNote,
          todayValue,
          cycleLabel: 'Balance left',
          cycleValue: `${money(balanceLeft)} · ${dayText}`,
        },
      },
    ]);
  }

  function sendPurchase() {
    const amount = parseWalletAmount(draft, whole ? 0 : 2);
    if (!amount) {
      setInvalid(true);
      return;
    }

    const allowance = purchaseAllowance ? roundDown(purchaseAllowance.amount) : undefined;
    const result = checkPurchase(amount, roundDown(availableBalance), allowance);
    const limit = purchaseAllowance?.dailyRemaining != null ? 'your remaining daily limit' : 'your Dynamic Daily Budget';
    const advice = result.result === 'funds'
      ? `With what money?! You’re ${money(result.difference)} short — your wallet doesn’t have it like that.`
      : result.result === 'allowance'
        ? `Put it back on the shelf. That’s ${money(result.difference)} over ${limit} (${money(result.comfortableLimit)}) — your self-control is begging for mercy.`
        : `Okay, big spender — this actually fits within ${plan ? limit : 'your available balance'}. Don’t let it go to your head.`;
    const exchange: Exchange = { question: `Can I spend ${money(amount)}?`, outcome: result.result, advice };

    if (plan && dynamicBudget !== null && result.result !== 'funds') {
      const projection = projectPurchase(amount, availableBalance, plan.budget.remaining, plan.daysRemaining, plan.cycle.end, plan.spentToday);
      const over = dailyBudget > 0 ? Math.max(0, projection.dailyPace - dailyBudget) : 0;
      const today = `Today’s spending would reach ${money(projection.dailyPace)}${over > 0 ? `, ${money(over)} over your daily limit` : ''}.`;
      const shortfall = projection.shortfall;
      const forecast = shortfall?.isToday
        ? `This purchase would make you ${shortfallDescriptions[shortfall.cause]} today.`
        : `If you spend ${money(projection.dailyPace)} per day from today, ${shortfall
          ? `you could ${shortfallDescriptions[shortfall.cause]} on ${formatCalendarDate(shortfall.date)}`
          : `your funds and budget would last through ${formatCalendarDate(plan.cycle.end)}`}.`;
      exchange.impact = { before: dynamicBudget, after: money(roundDown(projection.adjustedDailyBudget)), today, forecast };
    }

    setExchanges((current) => [...current, exchange]);
    setDraft('');
    setInvalid(false);
    Keyboard.dismiss();
  }

  return (
    <Dialog visible onClose={onClose} backdropColor={colors.dimBackdrop} scrollContent={false}>
      <View style={styles.header}>
        <TaliMark size={36} />
        <Text accessibilityRole="header" style={styles.heading}>Ask Tali</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Close Ask Tali" onPress={onClose} style={styles.close}>
          <X size={21} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView ref={transcript} style={styles.thread} contentContainerStyle={styles.messages}
        keyboardShouldPersistTaps="handled" onContentSizeChange={() => transcript.current?.scrollToEnd({ animated: false })}>
        {includesSamples ? <Text style={styles.sample}>Includes sample transactions.</Text> : null}
        <View style={styles.replyRow}>
          <TaliMark size={26} />
          <View style={styles.reply}>
            <Text accessibilityLabel="Tali: Enter a purchase amount and I’ll check how it fits your budget, or tap below to check your flexible daily target." style={styles.body}>
              Enter a purchase amount and I’ll check how it fits your budget, or tap below to check your flexible daily target.
            </Text>
          </View>
        </View>
        {exchanges.map(({ question, outcome, advice, bullets, impact, snapshot }, index) => (
          <View key={index} style={styles.exchange} accessibilityLiveRegion={index === exchanges.length - 1 ? 'polite' : 'none'}>
            <View style={styles.question}>
              <Text style={styles.questionText}>{question}</Text>
            </View>
            <View style={styles.replyRow}>
              <TaliMark size={26} />
              <View style={styles.reply}>
                <Text style={[styles.advice, outcome !== 'fits' && outcome !== 'info' && styles.warning]}>{advice}</Text>
                {bullets ? (
                  <View style={styles.bullets}>
                    {bullets.map((line) => (
                      <Text key={line} style={styles.body}>• {line}</Text>
                    ))}
                  </View>
                ) : null}
                {snapshot ? (
                  <View style={styles.impact}>
                    <Text style={styles.impactLabel}>Dynamic Daily Budget</Text>
                    <Text style={styles.snapshotAmount}>{snapshot.amount}</Text>
                    <Text style={styles.snapshotMeta}>{snapshot.paceNote}</Text>
                    <View style={styles.snapshotDivider} />
                    <View style={styles.snapshotRow}>
                      <Text style={styles.snapshotKey}>Spent today</Text>
                      <Text style={styles.snapshotVal}>{snapshot.todayValue}</Text>
                    </View>
                    <View style={styles.snapshotRow}>
                      <Text style={styles.snapshotKey}>{snapshot.cycleLabel}</Text>
                      <Text style={styles.snapshotVal}>{snapshot.cycleValue}</Text>
                    </View>
                  </View>
                ) : null}
                {impact ? (
                  <>
                    <View style={styles.impact}>
                      <Text style={styles.impactLabel}>Dynamic Daily Budget after purchase</Text>
                      <View style={styles.impactAmounts} accessible accessibilityLabel={`From ${impact.before} to ${impact.after} per day`}>
                        <Text style={styles.body}>{impact.before}</Text>
                        <ArrowRight size={15} color={colors.earnings} />
                        <Text style={styles.impactValue}>{impact.after}</Text>
                      </View>
                    </View>
                    <Text style={styles.body}>{impact.today}</Text>
                    <Text style={styles.body}>{impact.forecast}</Text>
                  </>
                ) : null}
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.composer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickPrompts}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={DYNAMIC_BUDGET_QUESTION}
            onPress={askDynamicBudget}
            style={({ pressed }) => [styles.quickChip, pressed && styles.quickChipPressed]}
          >
            <Text style={styles.quickChipText}>{DYNAMIC_BUDGET_QUESTION}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={EXPLAIN_DYNAMIC_QUESTION}
            onPress={explainDynamicBudget}
            style={({ pressed }) => [styles.quickChip, pressed && styles.quickChipPressed]}
          >
            <Text style={styles.quickChipText}>{EXPLAIN_DYNAMIC_QUESTION}</Text>
          </Pressable>
        </ScrollView>
        <Text style={styles.impactLabel}>Can I spend this?</Text>
        <View style={styles.composerRow}>
          <View style={[styles.amountBox, amountFocused && styles.focusedField, invalid && styles.invalidField]}>
            <Text accessible={false} aria-hidden style={styles.currencyPrefix}>
              {getCurrencySymbol(currency)}
            </Text>
            <TextInput
              nativeID="ask-tali-amount"
              accessibilityLabel={`Purchase amount in ${currency}`}
              value={draft}
              onChangeText={(value) => { setDraft(value); setInvalid(false); }}
              onFocus={() => setAmountFocused(true)}
              onBlur={() => setAmountFocused(false)}
              underlineColorAndroid="transparent"
              keyboardType={whole ? 'number-pad' : 'decimal-pad'}
              returnKeyType="send"
              onSubmitEditing={sendPurchase}
              submitBehavior="submit"
              placeholder={whole ? '0' : '0.00'}
              placeholderTextColor={colors.textMuted}
              style={styles.amountField}
            />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Check purchase" style={styles.send} onPress={sendPurchase}>
            <ArrowUp size={20} color={colors.onEarnings} />
          </Pressable>
        </View>
        {invalid ? <Text accessibilityLiveRegion="polite" style={styles.error}>Enter a valid amount greater than zero.</Text> : null}
      </View>
    </Dialog>
  );
}

const createStyles = (colors: ThemeColors) => ({
  header: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, paddingHorizontal: 14, paddingVertical: 8 },
  heading: { flex: 1, color: colors.text, fontWeight: '800' as const, fontSize: 19 },
  close: { width: 44, height: 44, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 22, backgroundColor: colors.bg },
  thread: { flex: 1, minHeight: 0, backgroundColor: colors.threadBg },
  messages: { padding: 14, gap: 14 },
  sample: { color: colors.textMuted, fontSize: 12, alignSelf: 'center' as const },
  exchange: { gap: 10 },
  question: {
    alignSelf: 'flex-end' as const,
    maxWidth: '88%' as const,
    backgroundColor: colors.earningsBg,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  questionText: { color: colors.onEarnings, lineHeight: 20, fontWeight: '600' as const },
  replyRow: { flexDirection: 'row' as const, alignItems: 'flex-start' as const, gap: 6, alignSelf: 'flex-start' as const, maxWidth: '96%' as const },
  reply: {
    flexShrink: 1,
    minWidth: 0,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    borderTopLeftRadius: 4,
    padding: 10,
    gap: 8,
  },
  advice: { color: colors.earnings, fontWeight: '700' as const, lineHeight: 20 },
  warning: { color: colors.destructive },
  body: { color: colors.text, fontSize: 14, lineHeight: 20 },
  impact: { backgroundColor: colors.tintGreen, borderRadius: 8, padding: 8, gap: 4 },
  impactLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '700' as const },
  impactAmounts: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, alignItems: 'center' as const, gap: 6 },
  impactValue: { color: colors.earnings, fontWeight: '800' as const, fontVariant: ['tabular-nums' as const] },
  bullets: { gap: 4 },
  snapshotAmount: { color: colors.earnings, fontSize: 18, fontWeight: '800' as const, fontVariant: ['tabular-nums' as const] },
  snapshotMeta: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  snapshotDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 2 },
  snapshotRow: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, gap: 8 },
  snapshotKey: { color: colors.textMuted, fontSize: 12, fontWeight: '600' as const },
  snapshotVal: { color: colors.text, fontSize: 12, fontWeight: '700' as const, fontVariant: ['tabular-nums' as const] },
  composer: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, padding: 12, gap: 8 },
  quickPrompts: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  quickChipPressed: { backgroundColor: colors.primarySoft },
  quickChipText: { color: colors.text, fontSize: 12, fontWeight: '700' as const },
  composerRow: { flexDirection: 'row' as const, alignItems: 'stretch' as const, gap: 8 },
  amountBox: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  currencyPrefix: { color: colors.textMuted, fontSize: 14, fontWeight: '600' as const, marginLeft: 10 },
  amountField: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch' as const,
    paddingHorizontal: 6,
    paddingVertical: 8,
    outlineWidth: 0,
    color: colors.text,
    fontSize: 16,
    fontWeight: '600' as const,
    fontVariant: ['tabular-nums' as const],
  },
  focusedField: { borderColor: colors.earnings, backgroundColor: colors.surface },
  invalidField: { borderColor: colors.destructive },
  send: { width: 48, minHeight: 48, borderRadius: 12, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: colors.earningsBg },
  error: { color: colors.destructive, fontSize: 12 },
});
