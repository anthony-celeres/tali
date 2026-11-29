import { Trash2 } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { KwartaColors } from '@/src/constants/theme';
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
  const isConfirmDisabled = busy || confirmDisabled;

  return (
    <Dialog blurBackdrop visible={visible} onClose={() => { if (!busy) onClose(); }}>
      <View style={styles.header}>
        <View style={styles.iconBadge}>
          <Trash2 size={18} color={KwartaColors.destructive} />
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

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F6ECEE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: KwartaColors.text,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: KwartaColors.textMuted,
  },
  summaryCard: {
    backgroundColor: KwartaColors.surfaceAlt,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: KwartaColors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 3,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: KwartaColors.text,
  },
  summarySubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: KwartaColors.textMuted,
  },
  error: {
    fontSize: 13,
    fontWeight: '600',
    color: KwartaColors.destructive,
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
    backgroundColor: KwartaColors.destructive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonPressed: {
    opacity: 0.85,
  },
  confirmText: {
    color: KwartaColors.surface,
    fontSize: 15,
    fontWeight: '700',
  },
  cancelButton: {
    minHeight: 44,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: KwartaColors.border,
    backgroundColor: KwartaColors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonPressed: {
    backgroundColor: KwartaColors.primarySoft,
  },
  cancelText: {
    color: KwartaColors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.5,
  },
});
