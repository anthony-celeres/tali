import { BlurTargetView, BlurView } from 'expo-blur';
import { createContext, useContext, useRef } from 'react';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { KwartaColors } from '@/src/constants/theme';

type BlurTarget = ComponentRef<typeof BlurTargetView>;
const BlurTargetContext = createContext<RefObject<BlurTarget | null> | undefined>(undefined);

export function DialogBlurTarget({ children }: { children: ReactNode }) {
  const target = useRef<BlurTarget>(null);
  if (Platform.OS !== 'android') return children;
  return (
    <BlurTargetContext.Provider value={target}>
      <BlurTargetView ref={target} style={styles.fill}>{children}</BlurTargetView>
    </BlurTargetContext.Provider>
  );
}

export function Dialog({ visible, onClose, children, blurBackdrop = false }: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  blurBackdrop?: boolean;
}) {
  const target = useContext(BlurTargetContext);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={[styles.fill, !blurBackdrop && styles.backdrop]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {visible && blurBackdrop ? (
          <BlurView testID="dialog-blur-backdrop" pointerEvents="none" style={StyleSheet.absoluteFill}
            blurTarget={target} blurMethod={target ? 'dimezisBlurView' : 'none'} intensity={8} />
        ) : null}
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View accessibilityViewIsModal style={styles.card}>{visible ? children : null}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { backgroundColor: KwartaColors.primary },
  content: { flexGrow: 1, justifyContent: 'center', padding: 16, width: '100%', maxWidth: 520, alignSelf: 'center' },
  card: { padding: 16, gap: 12, borderRadius: 16, borderWidth: 1, borderColor: KwartaColors.border, backgroundColor: KwartaColors.surface },
});
