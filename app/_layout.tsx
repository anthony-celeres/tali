import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { Platform } from 'react-native';
import 'react-native-reanimated';
import '../src/constants/web.css';

import { DialogBlurTarget } from '@/src/components/Dialog';
import { configureReminderPresentation } from '@/src/services/reminders';
import { useAppTheme } from '@/src/constants/theme';
import { useKwartaStore } from '@/src/store/useKwartaStore';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const hydrate = useKwartaStore((s) => s.hydrate);
  const isHydrated = useKwartaStore((s) => s.isHydrated);
  const { scheme, isDark, colors } = useAppTheme();

  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.bg,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        primary: colors.primary,
        notification: colors.text,
      },
    };
  }, [isDark, colors]);

  useEffect(() => {
    hydrate();
    void configureReminderPresentation().catch((error) => console.warn('Could not configure local reminders.', error));
  }, [hydrate]);

  useEffect(() => {
    if (isHydrated) {
      SplashScreen.hideAsync();
    }
  }, [isHydrated]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.style.colorScheme = scheme;
      document.body.style.backgroundColor = colors.bg;
    }
  }, [scheme, colors.bg]);

  if (!isHydrated) {
    return null;
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <DialogBlurTarget>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="add-income" options={{ presentation: 'modal', title: 'Add money' }} />
          <Stack.Screen
            name="add-expense"
            options={{
              presentation: 'modal',
              title: 'Log Expense',
            }}
          />
        </Stack>
      </DialogBlurTarget>
    </ThemeProvider>
  );
}
