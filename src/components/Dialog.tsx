import { BlurTargetView, BlurView } from 'expo-blur';
import { createContext, useContext, useRef } from 'react';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import type { ColorValue } from 'react-native';

import { type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';

type BlurTarget = ComponentRef<typeof BlurTargetView>;
const BlurTargetContext = createContext<RefObject<BlurTarget | null> | undefined>(undefined);

export function DialogBlurTarget({ children }: { children: ReactNode }) {
  const target = useRef<BlurTarget>(null);
  const styles = useThemedStyles(createStyles);
  if (Platform.OS !== 'android') return children;
  return (
    <BlurTargetContext.Provider value={target}>
      <BlurTargetView ref={target} style={styles.fill}>{children}</BlurTargetView>
    </BlurTargetContext.Provider>
  );
}

export function Dialog({ visible, onClose, children, blurBackdrop = false, backdropColor, scrollContent = true }: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  blurBackdrop?: boolean;
  backdropColor?: ColorValue;
  scrollContent?: boolean;
}) {
  const target = useContext(BlurTargetContext);
  const { colors, isDark } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const resolvedBackdrop = backdropColor ?? colors.dimBackdrop;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={[styles.fill, !blurBackdrop && { backgroundColor: resolvedBackdrop }]} behavior={Platform.OS === 'ios' && !scrollContent ? 'padding' : undefined}>
        {visible && blurBackdrop ? (
          <BlurView testID="dialog-blur-backdrop" pointerEvents="none" style={StyleSheet.absoluteFill}
            tint={isDark ? 'dark' : 'light'}
            blurTarget={target} blurMethod={target ? 'dimezisBlurView' : 'none'} intensity={8} />
        ) : null}
        {scrollContent ? (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} automaticallyAdjustKeyboardInsets>
            <View accessibilityViewIsModal style={styles.card}>{visible ? children : null}</View>
          </ScrollView>
        ) : (
          <View style={[styles.content, styles.fill]}>
            <View accessibilityViewIsModal style={[styles.card, styles.fixedCard]}>{visible ? children : null}</View>
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) => ({
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center' as const, padding: 16, width: '100%' as const, maxWidth: 520, alignSelf: 'center' as const },
  card: { padding: 16, gap: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  fixedCard: { flex: 1, maxHeight: 520, minHeight: 0, padding: 0, gap: 0, overflow: 'hidden' as const },
});
