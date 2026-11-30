import { type ThemeColors, useThemedStyles } from '@/src/constants/theme';

const createTransactionFormStyles = (colors: ThemeColors) => ({
  content: { padding: 20, paddingBottom: 40, gap: 10, width: '100%' as const, maxWidth: 540, alignSelf: 'center' as const },
  label: { color: colors.text, fontSize: 14, fontWeight: '700' as const },
  input: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
  },
  amount: { minHeight: 60, fontSize: 26, fontWeight: '700' as const, fontVariant: ['tabular-nums' as const] },
  button: {
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: colors.primary,
  },
  buttonText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' as const },
  secondary: { minHeight: 44, alignItems: 'center' as const, justifyContent: 'center' as const },
  deleteButton: { borderWidth: 1, borderRadius: 10, borderColor: colors.destructive },
  deleteLabel: { color: colors.destructive, fontSize: 14, fontWeight: '700' as const },
});

export function useTransactionFormStyles() {
  return useThemedStyles(createTransactionFormStyles);
}
