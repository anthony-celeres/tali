import { Tabs } from 'expo-router';
import { BookOpen, PieChart, ReceiptText, SlidersHorizontal } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { TaliMark } from '@/src/components/TaliMark';

import { type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';

export default function TabLayout() {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: { fontWeight: '600' },
        headerStyle: {
          backgroundColor: colors.bg,
        },
        headerTitleStyle: { fontWeight: '800' },
        headerTintColor: colors.text,
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerTitle: () => (
            <View style={styles.brand}>
              <TaliMark size={28} />
              <Text style={styles.brandText}>Tali</Text>
            </View>
          ),
          tabBarIcon: ({ color, size }) => <ReceiptText size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="summary"
        options={{
          title: 'Summary',
          tabBarIcon: ({ color, size }) => <PieChart size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="ledger"
        options={{
          title: 'Ledger',
          tabBarIcon: ({ color, size }) => <BookOpen size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => <SlidersHorizontal size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}

const createStyles = (colors: ThemeColors) => ({
  brand: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4 },
  brandText: { fontSize: 17, fontWeight: '800' as const, color: colors.text },
});
