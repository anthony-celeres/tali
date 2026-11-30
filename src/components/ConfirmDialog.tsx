import { Trash2 } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';
import { Dialog } from './Dialog';

type ConfirmDialogProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  itemTitle?: string;
  itemSubtitle?: string;
  confirmLabel: string;
  confirmDisabled?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  cancelLabel?: string;
  error?: string | null;
  children?: ReactNode;
};

/**
 * Confirmation modal for destructive actions (e.g., deleting an expense, earning, category, or resetting data).
 */
export function ConfirmDialog({
  visible,
  onClose,
  title,
  description,
  itemTitle,
  itemSubtitle,
  confirmLabel,
  confirmDisabled = false,
  busy = false,
  onConfirm,
  cancelLabel = 'Cancel',
  error,
  children,
}: ConfirmDialogProps) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const isConfirmDisabled = busy || confirmDisabled;

  return (
    <Dialog backdropColor={colors.dimBackdrop} visible={visible} onClose={() => { if (!busy) onClose(); }}>
      <View style={styles.header}>
        <View style={styles.iconBadge}>
          <Trash2 size={18} color={colors.destructive} />
        </View>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      </View>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {itemTitle || itemSubtitle ? (
        <View style={styles.summaryCard}>
          {itemTitle ? <Text style={styles.summaryTitle}>{itemTitle}</Text> : null}
          {itemSubtitle ? <Text style={styles.summarySubtitle}>{itemSubtitle}</Text> : null}
        </View>
      ) : null}
      {children}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          disabled={isConfirmDisabled}
          onPress={onConfirm}
          style={({ pressed }) => [
            styles.confirmButton,
            pressed && !isConfirmDisabled && styles.confirmButtonPressed,
            isConfirmDisabled && styles.disabled,
          ]}
        >
          <Text style={styles.confirmText}>{confirmLabel}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={onClose}
          style={({ pressed }) => [
            styles.cancelButton,
            pressed && !busy && styles.cancelButtonPressed,
            busy && styles.disabled,
          ]}
        >
          <Text style={styles.cancelText}>{cancelLabel}</Text>
        </Pressable>
      </View>
    </Dialog>
  );
}

const createStyles = (colors: ThemeColors) => ({
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.destructiveSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700' as const,
    color: colors.text,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  summaryCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 3,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.text,
  },
  summarySubtitle: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.textMuted,
  },
  error: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.destructive,
  },
  actions: {
    gap: 8,
    marginTop: 2,
  },
  confirmButton: {
    minHeight: 46,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: colors.destructiveBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  confirmButtonPressed: {
    opacity: 0.85,
  },
  confirmText: {
    color: colors.onDestructive,
    fontSize: 15,
    fontWeight: '700' as const,
  },
  cancelButton: {
    minHeight: 44,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  cancelButtonPressed: {
    backgroundColor: colors.primarySoft,
  },
  cancelText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700' as const,
  },
  disabled: {
    opacity: 0.5,
  },
});
