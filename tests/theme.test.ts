import { describe, expect, it } from 'vitest';

import {
  DarkKwartaColors,
  LightKwartaColors,
  categoryChartShade,
  getThemeColors,
  resolveColorScheme,
} from '@/src/constants/palette';
import { DEFAULT_SETTINGS } from '@/src/db/seed';

describe('theme palette and resolution', () => {
  it('defaults settings themeMode to system', () => {
    expect(DEFAULT_SETTINGS.themeMode).toBe('system');
  });

  it('resolves explicit light and dark overrides regardless of system scheme', () => {
    expect(resolveColorScheme('light', 'dark')).toBe('light');
    expect(resolveColorScheme('dark', 'light')).toBe('dark');
    expect(resolveColorScheme('dark', null)).toBe('dark');
  });

  it('follows system color scheme when themeMode is system or undefined', () => {
    expect(resolveColorScheme('system', 'dark')).toBe('dark');
    expect(resolveColorScheme('system', 'light')).toBe('light');
    expect(resolveColorScheme('system', null)).toBe('light');
    expect(resolveColorScheme(undefined, 'dark')).toBe('dark');
  });

  it('returns distinct light and dark palettes with matching keys', () => {
    const light = getThemeColors('light');
    const dark = getThemeColors('dark');

    expect(light).toBe(LightKwartaColors);
    expect(dark).toBe(DarkKwartaColors);
    expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort());
    expect(dark.bg).not.toBe(light.bg);
    expect(dark.surface).not.toBe(light.surface);
    expect(dark.text).not.toBe(light.text);
  });

  it('returns dark-mode chart shades when isDark is true', () => {
    expect(categoryChartShade(0, false)).toBe(LightKwartaColors.destructive);
    expect(categoryChartShade(0, true)).toBe(DarkKwartaColors.destructive);
  });
});
