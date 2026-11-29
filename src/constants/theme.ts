export const KwartaColors = {
  bg: '#F5F5F5',
  surface: '#FFFFFF',
  surfaceAlt: '#EEEEEE',
  border: '#DEDEDE',
  text: '#1C1C1C',
  textMuted: '#595959',
  primary: '#292929',
  primarySoft: '#E6E6E6',
  primaryDark: '#171717',
  warning: '#555555',
  danger: '#303030',
  earnings: '#123725',
  destructive: '#641D23',
};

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

const chartShades = [KwartaColors.destructive, '#823039', '#9D4750', '#B7636C', '#CD858D', '#E0AAB0'];

export function categoryChartShade(index: number): string {
  return chartShades[index % chartShades.length];
}
