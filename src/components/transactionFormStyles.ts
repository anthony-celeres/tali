import { StyleSheet } from 'react-native';
import { KwartaColors } from '@/src/constants/theme';

export const transactionFormStyles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40, gap: 10, width: '100%', maxWidth: 540, alignSelf: 'center' },
  label: { color: KwartaColors.text, fontSize: 14, fontWeight: '700' },
  input: { minHeight: 50, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: KwartaColors.border, backgroundColor: KwartaColors.surface, color: KwartaColors.text, fontSize: 16 },
  amount: { minHeight: 60, fontSize: 26, fontWeight: '700', fontVariant: ['tabular-nums'] },
  button: { minHeight: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: KwartaColors.primary },
  buttonText: { color: KwartaColors.surface, fontSize: 15, fontWeight: '700' },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  deleteButton: { borderWidth: 1, borderRadius: 10, borderColor: KwartaColors.destructive },
  deleteLabel: { color: KwartaColors.destructive, fontSize: 14, fontWeight: '700' },
});
