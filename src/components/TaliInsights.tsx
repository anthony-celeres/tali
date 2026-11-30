import { ArrowRight, MessageCircle } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';
import type { Advisory } from '@/src/domain/advisory';
import { AskTali, type AskTaliBudget } from './AskTali';
import { TaliMark } from './TaliMark';

const TALI_QUOTES: Record<string, string> = {
  healthy: 'Look at you actually sticking to your budget. Who are you and what did you do with the old you?',
  history: 'You’ve barely logged anything and want a forecast? Give me a few more receipts to work with.',
  setup: 'No budget yet? Bold strategy. Let’s see how “just winging it” works out for your wallet.',
  'near-budget': 'Careful now — your budget is hanging on by a thread and you’re still eyeing that checkout button.',
  overspending: 'Why even set a daily limit if you’re just going to speedrun past it? Your self-control clearly took the day off.',
  'budget-forecast': 'At this pace, your budget is going to retire early before the cycle even finishes.',
  'budget-used': 'Congratulations, you speed-ran your entire budget. Hope whatever you bought was worth it.',
  shortage: 'Your spending pace says “rich,” your balance says “instant noodles.” Fix the math before the cycle ends.',
  balance: 'Your balance is looking a little too humble right now. Maybe double-check before tapping buy.',
};

export function TaliInsights({ advisories, onOpenBudget, ...budget }: AskTaliBudget & {
  advisories: Advisory[];
  onOpenBudget?: () => void;
}) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [askTaliOpen, setAskTaliOpen] = useState(false);
  const [primary] = advisories;
  const quote = primary ? TALI_QUOTES[primary.id] ?? primary.title : null;

  return (
    <View style={styles.card}>
      {budget.includesSamples ? <Text style={styles.sample}>Includes sample transactions. These insights are for demonstration.</Text> : null}
      {primary && quote ? (
        <View style={styles.quoteBox} accessibilityLiveRegion="polite">
          <Text style={[styles.quoteText, primary.warning && styles.warning]}>“{quote}”</Text>
          {primary.message ? <Text style={styles.body}>{primary.message}</Text> : null}
          {onOpenBudget && primary.id === 'setup' ? (
            <Pressable accessibilityRole="button" onPress={onOpenBudget} style={styles.toggle}>
              <Text style={styles.action}>Open Budget settings</Text><ArrowRight size={15} color={colors.earnings} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <View style={styles.footer}>
        <View style={styles.byline}>
          <TaliMark size={20} />
          <Text style={styles.bylineText}>— Tali</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: askTaliOpen }}
          onPress={() => setAskTaliOpen(true)}
          style={({ pressed }) => [styles.askButton, pressed && styles.askButtonPressed]}>
          <MessageCircle size={16} color={colors.onEarnings} />
          <Text style={styles.askLabel}>Ask Tali</Text>
        </Pressable>
      </View>
      {askTaliOpen ? <AskTali {...budget} onClose={() => setAskTaliOpen(false)} /> : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  sample: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  quoteBox: {
    gap: 6,
  },
  quoteText: {
    fontSize: 18,
    fontWeight: '700' as const,
    fontStyle: 'italic' as const,
    lineHeight: 25,
    color: colors.text,
  },
  warning: { color: colors.destructive },
  body: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  action: { color: colors.earnings, fontSize: 13, fontWeight: '700' as const, lineHeight: 19 },
  toggle: { minHeight: 36, flexDirection: 'row' as const, gap: 5, alignItems: 'center' as const, alignSelf: 'flex-start' as const, marginTop: 2 },
  footer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 10,
  },
  byline: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6 },
  bylineText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' as const, fontStyle: 'italic' as const },
  askButton: {
    minHeight: 40,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.earningsBg,
  },
  askButtonPressed: { opacity: 0.85 },
  askLabel: { color: colors.onEarnings, fontSize: 13, fontWeight: '700' as const },
});
