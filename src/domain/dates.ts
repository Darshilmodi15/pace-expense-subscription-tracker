import type { LanguageCode } from './types';

export interface DateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_REGEX = /^(\d{4})-(\d{2})$/;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (month < 1 || month > 12) return 0;
  const lengths = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return lengths[month - 1];
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateParts(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
}

export function parseDateParts(dateStr: string): DateParts | null {
  const match = DATE_REGEX.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2200) return null;
  if (month < 1 || month > 12) return null;
  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) return null;
  return { year, month, day };
}

export function isValidDateString(dateStr: string): boolean {
  return parseDateParts(dateStr) !== null;
}

export function getTodayIST(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(now);
  const year = Number(parts.find((p) => p.type === 'year')?.value ?? '2026');
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? '1');
  const day = Number(parts.find((p) => p.type === 'day')?.value ?? '1');
  return formatDateParts(year, month, day);
}

export function getMonthKey(dateStr: string): string {
  const parts = parseDateParts(dateStr);
  if (!parts) return dateStr.slice(0, 7);
  return `${String(parts.year).padStart(4, '0')}-${pad2(parts.month)}`;
}

export function parseMonthKey(monthKey: string): { year: number; month: number } | null {
  const match = MONTH_REGEX.exec(monthKey.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

export function getStartOfMonth(dateOrMonth: string): string {
  const mk = dateOrMonth.length === 7 ? dateOrMonth : getMonthKey(dateOrMonth);
  return `${mk}-01`;
}

export function getEndOfMonth(dateOrMonth: string): string {
  const mk = dateOrMonth.length === 7 ? dateOrMonth : getMonthKey(dateOrMonth);
  const parsed = parseMonthKey(mk);
  if (!parsed) return `${mk}-28`;
  const lastDay = daysInMonth(parsed.year, parsed.month);
  return formatDateParts(parsed.year, parsed.month, lastDay);
}

export function addMonthsToMonthKey(monthKey: string, delta: number): string {
  const parsed = parseMonthKey(monthKey);
  if (!parsed) return monthKey;
  const total = parsed.year * 12 + (parsed.month - 1) + delta;
  const year = Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12 + 1;
  return `${String(year).padStart(4, '0')}-${pad2(month)}`;
}

export function listMonthsInclusive(startMonth: string, endMonth: string): string[] {
  if (startMonth > endMonth) return [];
  const result: string[] = [];
  let current = startMonth;
  let guard = 0;
  while (current <= endMonth && guard < 1200) {
    result.push(current);
    current = addMonthsToMonthKey(current, 1);
    guard += 1;
  }
  return result;
}

export function diffDays(fromDate: string, toDate: string): number {
  const a = parseDateParts(fromDate);
  const b = parseDateParts(toDate);
  if (!a || !b) return 0;
  const utcA = Date.UTC(a.year, a.month - 1, a.day);
  const utcB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((utcB - utcA) / 86_400_000);
}

export function addDays(dateStr: string, days: number): string {
  const p = parseDateParts(dateStr);
  if (!p) return dateStr;
  const dt = new Date(Date.UTC(p.year, p.month - 1, p.day + days));
  return formatDateParts(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function addMonthsPreservingDay(
  dateStr: string,
  monthsToAdd: number,
  originalBillingDay?: number
): string {
  const p = parseDateParts(dateStr);
  if (!p) return dateStr;
  const anchorDay = originalBillingDay ?? p.day;
  const totalMonths = p.year * 12 + (p.month - 1) + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12 + 1;
  const maxDay = daysInMonth(targetYear, targetMonth);
  const targetDay = Math.min(anchorDay, maxDay);
  return formatDateParts(targetYear, targetMonth, targetDay);
}

export function addYearsPreservingDay(
  dateStr: string,
  yearsToAdd: number,
  originalBillingDay?: number
): string {
  const p = parseDateParts(dateStr);
  if (!p) return dateStr;
  const anchorDay = originalBillingDay ?? p.day;
  const targetYear = p.year + yearsToAdd;
  const maxDay = daysInMonth(targetYear, p.month);
  const targetDay = Math.min(anchorDay, maxDay);
  return formatDateParts(targetYear, p.month, targetDay);
}

export function getDayOfWeek(dateStr: string): number {
  const p = parseDateParts(dateStr);
  if (!p) return 0;
  return new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay();
}

export function getIntlLocale(lang: LanguageCode): string {
  if (lang === 'hi') return 'hi-IN';
  if (lang === 'gu') return 'gu-IN';
  return 'en-IN';
}

export function formatDisplayDate(
  dateStr: string,
  lang: LanguageCode = 'en',
  variant: 'short' | 'medium' | 'long' = 'medium'
): string {
  const p = parseDateParts(dateStr);
  if (!p) return dateStr;
  const utcDate = new Date(Date.UTC(p.year, p.month - 1, p.day));
  const options: Intl.DateTimeFormatOptions =
    variant === 'short'
      ? { day: 'numeric', month: 'short', timeZone: 'UTC' }
      : variant === 'long'
        ? { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }
        : { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' };
  return new Intl.DateTimeFormat(getIntlLocale(lang), options).format(utcDate);
}

export function formatShortDate(dateStr: string, lang: LanguageCode = 'en'): string {
  return formatDisplayDate(dateStr, lang, 'short');
}

export function formatMonthLabel(monthKey: string, lang: LanguageCode = 'en', short = false): string {
  const parsed = parseMonthKey(monthKey);
  if (!parsed) return monthKey;
  const utcDate = new Date(Date.UTC(parsed.year, parsed.month - 1, 1));
  return new Intl.DateTimeFormat(getIntlLocale(lang), {
    month: short ? 'short' : 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(utcDate);
}

export function formatShortMonthOnly(monthKey: string, lang: LanguageCode = 'en'): string {
  const parsed = parseMonthKey(monthKey);
  if (!parsed) return monthKey;
  const utcDate = new Date(Date.UTC(parsed.year, parsed.month - 1, 1));
  return new Intl.DateTimeFormat(getIntlLocale(lang), {
    month: 'short',
    timeZone: 'UTC',
  }).format(utcDate);
}
