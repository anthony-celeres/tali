import type { BudgetConfig } from './types';
import { isLocalDateKey } from './summary';

const dayMs = 86_400_000;

export function civilDate(key: string): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

export function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(key: string, days: number): string {
  return dateKey(new Date(civilDate(key).getTime() + days * dayMs));
}

export function daysBetween(start: string, end: string): number {
  return (civilDate(end).getTime() - civilDate(start).getTime()) / dayMs;
}

export function addMonths(key: string, months: number): string {
  const date = civilDate(key);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months + 1, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return dateKey(date);
}

export function formatCalendarDate(key: string): string {
  return civilDate(key).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function getBudgetCycle(config: BudgetConfig, today: string) {
  if (config.budgetCentavos <= 0) return null;
  const anchor = config.budgetStartDate && isLocalDateKey(config.budgetStartDate) ? config.budgetStartDate : '1970-01-01';
  if (today < anchor) return null;

  if (config.budgetPeriod === 'daily') return { start: today, end: today, length: 1 };
  if (config.budgetPeriod === 'weekly') return getWeeklyCycle(anchor, today);

  return getMonthlyCycle(anchor, today);
}

export function getWeeklyCycle(anchor: string, date: string) {
  const start = addDays(anchor, Math.floor(daysBetween(anchor, date) / 7) * 7);
  return { start, end: addDays(start, 6), length: 7 };
}

export function getMonthlyCycle(anchor: string, date: string, shift = 0) {
  const [anchorYear, anchorMonth] = anchor.split('-').map(Number);
  const [year, month] = date.split('-').map(Number);
  let offset = (year - anchorYear) * 12 + month - anchorMonth;
  if (date < addMonths(anchor, offset)) offset -= 1;
  offset += shift;
  const start = addMonths(anchor, offset);
  const next = addMonths(anchor, offset + 1);
  return { start, end: addDays(next, -1), length: daysBetween(start, next) };
}
