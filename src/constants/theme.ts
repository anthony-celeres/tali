import { useMemo } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { useKwartaStore } from '@/src/store/useKwartaStore';
import {
  CATEGORY_ICON_OPTIONS,
  DarkKwartaColors,
  KwartaColors,
  LightKwartaColors,
  categoryChartShade,
  getThemeColors,
  resolveColorScheme,
  type ResolvedColorScheme,
  type ThemeColors,
} from './palette';

export {
  CATEGORY_ICON_OPTIONS,
  DarkKwartaColors,
  KwartaColors,
  LightKwartaColors,
  categoryChartShade,
  getThemeColors,
  resolveColorScheme,
  type ResolvedColorScheme,
  type ThemeColors,
};

export interface AppTheme {
  scheme: ResolvedColorScheme;
  isDark: boolean;
  colors: ThemeColors;
}

/** Resolves the active light or dark theme from user preference and system appearance. */
export function useAppTheme(): AppTheme {
  const themeMode = useKwartaStore((state) => state.settings.themeMode);
  const systemScheme = useColorScheme();

  return useMemo(() => {
    const scheme = resolveColorScheme(themeMode, systemScheme);
    return {
      scheme,
      isDark: scheme === 'dark',
      colors: getThemeColors(scheme),
    };
  }, [themeMode, systemScheme]);
}

type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

/** Memoizes a StyleSheet against the active theme colors. */
export function useThemedStyles<T extends NamedStyles<T>>(
  factory: (colors: ThemeColors) => T,
): T {
  const { colors } = useAppTheme();
  return useMemo(() => StyleSheet.create(factory(colors)), [colors, factory]);
}
