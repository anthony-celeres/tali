import { Tabs } from 'expo-router';
import { BookOpen, PieChart, ReceiptText, SlidersHorizontal } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TaliMark } from '@/src/components/TaliMark';

import { KwartaColors } from '@/src/constants/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: KwartaColors.primary,
        tabBarInactiveTintColor: KwartaColors.textMuted,
        tabBarStyle: {
          backgroundColor: KwartaColors.surface,
          borderTopColor: KwartaColors.border,
        },
        tabBarLabelStyle: { fontWeight: '600' },
        headerStyle: {
          backgroundColor: KwartaColors.bg,
        },
        headerTitleStyle: { fontWeight: '800' },
        headerTintColor: KwartaColors.text,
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

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  brandText: { fontSize: 17, fontWeight: '800', color: KwartaColors.text },
});
