import type { LanguageCode } from './types';
import { getIntlLocale } from './dates';

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  return paise / 100;
}

export function parseRupeesInput(raw: string, allowZero = false): number | null {
  const cleaned = raw.trim().replace(/[₹,\s]/g, '');
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return null;
  const paise = Math.round(value * 100);
  if (allowZero ? paise < 0 : paise <= 0) return null;
  if (paise > 1_000_000_000_00) return null; // guard against overflow
  return paise;
}

/**
 * Parses signed rupee amounts (for credit card opening balances and statement reconciliation).
 * Accepts optional leading '-' or '+', strips currency symbols/commas/spaces,
 * and rejects invalid strings, NaN, or overflow.
 */
export function parseSignedRupeesInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/[₹,\s]/g, '');
  if (!cleaned) return null;
  if (!/^[+-]?\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return null;
  const paise = Math.round(value * 100);
  if (Math.abs(paise) > 1_000_000_000_00) return null;
  return paise === 0 ? 0 : paise;
}

export interface FormatINROptions {
  showSign?: boolean;
  showDecimals?: 'auto' | 'always' | 'never';
  lang?: LanguageCode;
}

export function formatINR(paise: number, options: FormatINROptions = {}): string {
  const { showSign = false, showDecimals = 'auto', lang = 'en' } = options;
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const isNegative = safePaise < 0;
  const absPaise = Math.abs(safePaise);

  let rupees = absPaise / 100;
  const hasFraction = absPaise % 100 !== 0;

  let minFrac = 0;
  let maxFrac = 0;
  if (showDecimals === 'always') {
    minFrac = 2;
    maxFrac = 2;
  } else if (showDecimals === 'auto' && hasFraction) {
    minFrac = 2;
    maxFrac = 2;
  } else if (showDecimals === 'never') {
    rupees = Math.round(absPaise / 100);
  }

  // Keep Latin digits with Indian lakh/crore grouping for crisp tabular alignment
  const locale = `${getIntlLocale(lang)}-u-nu-latn`;
  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  }).format(rupees);

  if (isNegative && rupees > 0) return `-${formatted}`;
  if (showSign && safePaise > 0 && rupees > 0) return `+${formatted}`;
  return formatted;
}

export function formatCompactINR(paise: number): string {
  const absPaise = Math.abs(Math.round(paise));
  const rupees = absPaise / 100;
  const sign = paise < 0 ? '-' : '';
  if (rupees >= 10_000_000) {
    const cr = rupees / 10_000_000;
    return `${sign}₹${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(1)}Cr`;
  }
  if (rupees >= 100_000) {
    const l = rupees / 100_000;
    return `${sign}₹${l % 1 === 0 ? l.toFixed(0) : l.toFixed(1)}L`;
  }
  if (rupees >= 1_000) {
    const k = rupees / 1_000;
    return `${sign}₹${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  return `${sign}₹${Math.round(rupees)}`;
}

export function formatPaiseForInput(paise: number): string {
  const abs = Math.abs(Math.round(paise));
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  if (rem === 0) return String(whole);
  return `${whole}.${String(rem).padStart(2, '0')}`;
}

export function formatSignedPaiseForInput(paise: number): string {
  const rounded = Math.round(paise);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}${formatPaiseForInput(rounded)}`;
}

export function formatPaiseForCsv(paise: number): string {
  return formatPaiseForInput(paise);
}
