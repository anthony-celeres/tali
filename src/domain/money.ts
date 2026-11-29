import type { CurrencyCode } from './types';

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  PHP: '₱',
  USD: '$',
  EUR: '€',
  JPY: '¥',
  SGD: 'S$',
};

/**
 * Converts a user-entered decimal string or number (e.g. "125.50") to integer centavos (12550).
 * Returns 0 for invalid or negative inputs.
 */
export function parseAmountToCentavos(input: string | number): number {
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input <= 0) return 0;
    return Math.round(input * 100);
  }
  const cleaned = input.replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.round(parsed * 100);
}

/**
 * Formats integer centavos into a display string with currency symbol and thousands separators.
 */
export function formatCentavos(
  centavos: number,
  currency: CurrencyCode = 'PHP',
  options?: { compact?: boolean; showSign?: boolean }
): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? '₱';
  const isNegative = centavos < 0;
  const absAmount = Math.abs(centavos) / 100;

  let formatted: string;
  if (options?.compact && absAmount >= 1000) {
    const k = absAmount / 1000;
    formatted = `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
  } else {
    formatted = absAmount.toLocaleString('en-US', {
      minimumFractionDigits: currency === 'JPY' ? 0 : 2,
      maximumFractionDigits: currency === 'JPY' ? 0 : 2,
    });
  }

  const prefix = isNegative ? '-' : options?.showSign && centavos > 0 ? '+' : '';
  return `${prefix}${symbol}${formatted}`;
}

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_SYMBOLS[currency] ?? '₱';
}
