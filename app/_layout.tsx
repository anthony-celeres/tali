import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';
import '../src/constants/web.css';

import { DialogBlurTarget } from '@/src/components/Dialog';
import { configureReminderPresentation } from '@/src/services/reminders';
import { KwartaColors } from '@/src/constants/theme';
import { useKwartaStore } from '@/src/store/useKwartaStore';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

const KwartaTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: KwartaColors.bg,
    card: KwartaColors.surface,
    text: KwartaColors.text,
    border: KwartaColors.border,
    primary: KwartaColors.primary,
    notification: KwartaColors.text,
  },
};

export default function RootLayout() {
  const hydrate = useKwartaStore((s) => s.hydrate);
  const isHydrated = useKwartaStore((s) => s.isHydrated);

  useEffect(() => {
    hydrate();
    void configureReminderPresentation().catch((error) => console.warn('Could not configure local reminders.', error));
  }, [hydrate]);

  useEffect(() => {
    if (isHydrated) {
      SplashScreen.hideAsync();
    }
  }, [isHydrated]);

  if (!isHydrated) {
    return null;
  }

  return (
    <ThemeProvider value={KwartaTheme}>
      <StatusBar style="dark" />
      <DialogBlurTarget>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="add-income" options={{ presentation: 'modal', title: 'Add money' }} />
          <Stack.Screen
            name="add-expense"
            options={{
              presentation: 'modal',
              title: 'Log Expense',
              headerStyle: { backgroundColor: KwartaColors.surface },
              headerTintColor: KwartaColors.text,
            }}
          />
        </Stack>
      </DialogBlurTarget>
    </ThemeProvider>
  );
}
