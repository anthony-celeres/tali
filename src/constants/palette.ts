import type { ThemeMode } from '@/src/domain/types';

export type ResolvedColorScheme = 'light' | 'dark';

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  dimBackdrop: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  primarySoft: string;
  primaryDark: string;
  warning: string;
  danger: string;
  earnings: string;
  earningsBg: string;
  onEarnings: string;
  destructive: string;
  destructiveBg: string;
  onDestructive: string;
  destructiveSoft: string;
  walletBg: string;
  walletLabel: string;
  walletText: string;
  walletPositive: string;
  walletBorder: string;
  walletNegative: string;
  tintGreen: string;
  tintGreenStrong: string;
  threadBg: string;
  inputBorder: string;
  inputFocusBg: string;
}

export const LightKwartaColors: ThemeColors = {
  bg: '#F5F5F5',
  surface: '#FFFFFF',
  surfaceAlt: '#EEEEEE',
  border: '#DEDEDE',
  dimBackdrop: 'rgba(12, 24, 18, 0.64)',
  text: '#1C1C1C',
  textMuted: '#595959',
  primary: '#292929',
  onPrimary: '#FFFFFF',
  primarySoft: '#E6E6E6',
  primaryDark: '#171717',
  warning: '#555555',
  danger: '#303030',
  earnings: '#123725',
  earningsBg: '#1E7E4F',
  onEarnings: '#FFFFFF',
  destructive: '#641D23',
  destructiveBg: '#C03945',
  onDestructive: '#FFFFFF',
  destructiveSoft: '#F6ECEE',
  walletBg: '#C5E6D0',
  walletLabel: '#224D36',
  walletText: '#123725',
  walletPositive: '#123725',
  walletBorder: 'rgba(18, 55, 37, 0.2)',
  walletNegative: '#641D23',
  tintGreen: '#E8F2EC',
  tintGreenStrong: '#DCEBE1',
  threadBg: '#F3F7F4',
  inputBorder: '#9EA8A1',
  inputFocusBg: '#F3F7F4',
};

export const DarkKwartaColors: ThemeColors = {
  bg: '#0F1110',
  surface: '#1A1D1B',
  surfaceAlt: '#252927',
  border: '#313633',
  dimBackdrop: 'rgba(0, 0, 0, 0.75)',
  text: '#F2F4F3',
  textMuted: '#9FA6A2',
  primary: '#EAECEB',
  onPrimary: '#141615',
  primarySoft: '#2C312E',
  primaryDark: '#FFFFFF',
  warning: '#B8BDBB',
  danger: '#F28B82',
  earnings: '#4CC38A',
  earningsBg: '#1F6E4A',
  onEarnings: '#FFFFFF',
  destructive: '#F2747D',
  destructiveBg: '#A62C35',
  onDestructive: '#FFFFFF',
  destructiveSoft: '#381B1E',
  walletBg: '#1F4A34',
  walletLabel: '#FFFFFF',
  walletText: '#FFFFFF',
  walletPositive: '#86EFAC',
  walletBorder: 'rgba(255, 255, 255, 0.24)',
  walletNegative: '#F2747D',
  tintGreen: '#183526',
  tintGreenStrong: '#214734',
  threadBg: '#111312',
  inputBorder: '#3B423E',
  inputFocusBg: '#202623',
};

export const KwartaColors = LightKwartaColors;

export const CATEGORY_ICON_OPTIONS = [
  'utensils',
  'car',
  'shopping-basket',
  'zap',
  'coffee',
  'shopping-bag',
  'heart-pulse',
  'user',
  'home',
  'gamepad-2',
  'book-open',
] as const;

const lightChartShades = [LightKwartaColors.destructive, '#823039', '#9D4750', '#B7636C', '#CD858D', '#E0AAB0'];
const darkChartShades = [DarkKwartaColors.destructive, '#D95B66', '#C24753', '#A83844', '#8F2D38', '#75232C'];

export function resolveColorScheme(
  themeMode: ThemeMode | undefined,
  systemScheme: 'light' | 'dark' | 'unspecified' | null | undefined,
): ResolvedColorScheme {
  if (themeMode === 'light' || themeMode === 'dark') {
    return themeMode;
  }
  return systemScheme === 'dark' ? 'dark' : 'light';
}

export function getThemeColors(scheme: ResolvedColorScheme): ThemeColors {
  return scheme === 'dark' ? DarkKwartaColors : LightKwartaColors;
}

export function categoryChartShade(index: number, isDark = false): string {
  const shades = isDark ? darkChartShades : lightChartShades;
  return shades[index % shades.length];
}
