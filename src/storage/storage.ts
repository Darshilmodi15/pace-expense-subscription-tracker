import {
  EXPENSE_CATEGORIES,
  STORAGE_SCHEMA_VERSION,
  type BudgetsConfig,
  type ExpenseCategory,
  type FontSizePreference,
  type LanguageCode,
  type PaceState,
  type Subscription,
  type ThemePreference,
  type Transaction,
  type UserPreferences,
} from '../domain/types';
import { getTodayIST, isValidDateString, parseDateParts } from '../domain/dates';
import { buildDemoDataset } from '../domain/demo';

export const STORAGE_KEY = 'pace_finance_state_v1';

export type StorageErrorKind = 'corrupt' | 'blocked' | 'quota';

export interface StorageLoadResult {
  status: 'ok' | 'empty' | 'error';
  state?: PaceState;
  errorKind?: StorageErrorKind;
  errorMessage?: string;
  rawCorruptData?: string;
}

export interface StorageSaveResult {
  ok: boolean;
  errorKind?: StorageErrorKind;
  errorMessage?: string;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  fontSize: 'md',
  language: 'en',
  todayOverride: null,
};

const EXPENSE_SET = new Set<string>(EXPENSE_CATEGORIES);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function validateTransaction(raw: unknown): Transaction | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;
  if (typeof raw.date !== 'string' || !isValidDateString(raw.date)) return null;
  if (raw.type !== 'expense' && raw.type !== 'income') return null;

  if (raw.type === 'income') {
    if (raw.category !== 'Income') return null;
  } else {
    if (typeof raw.category !== 'string' || !EXPENSE_SET.has(raw.category)) return null;
  }

  if (
    typeof raw.amountPaise !== 'number' ||
    !Number.isInteger(raw.amountPaise) ||
    raw.amountPaise <= 0
  ) {
    return null;
  }

  const note = typeof raw.note === 'string' ? raw.note : '';
  const recurring = typeof raw.recurring === 'boolean' ? raw.recurring : false;

  const tx: Transaction = {
    id: raw.id,
    date: raw.date,
    type: raw.type,
    category: raw.category as Transaction['category'],
    amountPaise: raw.amountPaise,
    note,
    recurring,
  };

  if (typeof raw.linkedSubscriptionId === 'string' && raw.linkedSubscriptionId) {
    tx.linkedSubscriptionId = raw.linkedSubscriptionId;
  }
  if (typeof raw.linkedRenewalDate === 'string' && isValidDateString(raw.linkedRenewalDate)) {
    tx.linkedRenewalDate = raw.linkedRenewalDate;
  }

  return tx;
}

function validateSubscription(raw: unknown): Subscription | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null;
  if (
    typeof raw.amountPaise !== 'number' ||
    !Number.isInteger(raw.amountPaise) ||
    raw.amountPaise <= 0
  ) {
    return null;
  }
  if (raw.cycle !== 'monthly' && raw.cycle !== 'yearly') return null;
  if (typeof raw.category !== 'string' || !EXPENSE_SET.has(raw.category)) return null;
  if (typeof raw.nextRenewalDate !== 'string' || !isValidDateString(raw.nextRenewalDate)) {
    return null;
  }
  if (raw.status !== 'active' && raw.status !== 'paused') return null;

  const parsedNext = parseDateParts(raw.nextRenewalDate);
  const billingDay =
    typeof raw.billingDay === 'number' &&
    Number.isInteger(raw.billingDay) &&
    raw.billingDay >= 1 &&
    raw.billingDay <= 31
      ? raw.billingDay
      : parsedNext?.day ?? 1;

  const paidRenewalDates = Array.isArray(raw.paidRenewalDates)
    ? raw.paidRenewalDates.filter(
        (d): d is string => typeof d === 'string' && isValidDateString(d)
      )
    : [];

  return {
    id: raw.id,
    name: raw.name.trim(),
    amountPaise: raw.amountPaise,
    cycle: raw.cycle,
    category: raw.category as ExpenseCategory,
    nextRenewalDate: raw.nextRenewalDate,
    billingDay,
    status: raw.status,
    paidRenewalDates,
  };
}

function validateBudgets(raw: unknown): BudgetsConfig | null {
  if (!isPlainObject(raw)) return null;
  const overall = raw.overallMonthlyPaise;
  let overallMonthlyPaise: number | null = null;
  if (overall !== null && overall !== undefined) {
    if (typeof overall !== 'number' || !Number.isInteger(overall) || overall <= 0) {
      return null;
    }
    overallMonthlyPaise = overall;
  }

  const categories: Partial<Record<ExpenseCategory, number | null>> = {};
  if (isPlainObject(raw.categories)) {
    for (const cat of EXPENSE_CATEGORIES) {
      const val = raw.categories[cat];
      if (val === null || val === undefined) {
        categories[cat] = null;
      } else if (typeof val === 'number' && Number.isInteger(val) && val > 0) {
        categories[cat] = val;
      } else {
        return null;
      }
    }
  }

  return { overallMonthlyPaise, categories };
}

function validatePreferences(raw: unknown): UserPreferences {
  if (!isPlainObject(raw)) return { ...DEFAULT_PREFERENCES };

  const theme: ThemePreference =
    raw.theme === 'dark' || raw.theme === 'light' || raw.theme === 'system'
      ? raw.theme
      : DEFAULT_PREFERENCES.theme;

  const fontSize: FontSizePreference =
    raw.fontSize === 'sm' ||
    raw.fontSize === 'md' ||
    raw.fontSize === 'lg' ||
    raw.fontSize === 'xl'
      ? raw.fontSize
      : DEFAULT_PREFERENCES.fontSize;

  const language: LanguageCode =
    raw.language === 'en' || raw.language === 'hi' || raw.language === 'gu'
      ? raw.language
      : DEFAULT_PREFERENCES.language;

  const todayOverride =
    typeof raw.todayOverride === 'string' && isValidDateString(raw.todayOverride)
      ? raw.todayOverride
      : null;

  return { theme, fontSize, language, todayOverride };
}

export function validatePaceState(raw: unknown): { ok: true; state: PaceState } | { ok: false; reason: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, reason: 'Root data is not a JSON object.' };
  }
  if (raw.version !== STORAGE_SCHEMA_VERSION) {
    return {
      ok: false,
      reason: `Unsupported schema version (${String(raw.version)}). Expected version ${STORAGE_SCHEMA_VERSION}.`,
    };
  }
  if (!Array.isArray(raw.transactions)) {
    return { ok: false, reason: 'Transactions list is missing or invalid.' };
  }
  if (!Array.isArray(raw.subscriptions)) {
    return { ok: false, reason: 'Subscriptions list is missing or invalid.' };
  }

  const transactions: Transaction[] = [];
  for (let i = 0; i < raw.transactions.length; i += 1) {
    const validated = validateTransaction(raw.transactions[i]);
    if (!validated) {
      return { ok: false, reason: `Transaction record #${i + 1} failed validation.` };
    }
    transactions.push(validated);
  }

  const subscriptions: Subscription[] = [];
  for (let i = 0; i < raw.subscriptions.length; i += 1) {
    const validated = validateSubscription(raw.subscriptions[i]);
    if (!validated) {
      return { ok: false, reason: `Subscription record #${i + 1} failed validation.` };
    }
    subscriptions.push(validated);
  }

  const budgets = validateBudgets(raw.budgets);
  if (!budgets) {
    return { ok: false, reason: 'Budgets configuration is invalid.' };
  }

  const preferences = validatePreferences(raw.preferences);
  const initializedDemo = typeof raw.initializedDemo === 'boolean' ? raw.initializedDemo : true;

  return {
    ok: true,
    state: {
      version: STORAGE_SCHEMA_VERSION,
      transactions,
      subscriptions,
      budgets,
      preferences,
      initializedDemo,
    },
  };
}

export function createInitialDemoState(): PaceState {
  const today = getTodayIST();
  const demo = buildDemoDataset(today);
  return {
    version: STORAGE_SCHEMA_VERSION,
    transactions: demo.transactions,
    subscriptions: demo.subscriptions,
    budgets: demo.budgets,
    preferences: { ...DEFAULT_PREFERENCES },
    initializedDemo: true,
  };
}

export function createEmptyState(preferences: UserPreferences = DEFAULT_PREFERENCES): PaceState {
  return {
    version: STORAGE_SCHEMA_VERSION,
    transactions: [],
    subscriptions: [],
    budgets: {
      overallMonthlyPaise: null,
      categories: {},
    },
    preferences: { ...preferences },
    initializedDemo: true,
  };
}

export function loadStateFromStorage(storageObj?: Storage): StorageLoadResult {
  let store: Storage;
  try {
    store = storageObj ?? window.localStorage;
    // Probe access
    const probeKey = '__pace_probe__';
    store.setItem(probeKey, '1');
    store.removeItem(probeKey);
  } catch (err) {
    return {
      status: 'error',
      errorKind: 'blocked',
      errorMessage:
        err instanceof Error
          ? err.message
          : 'Browser localStorage is blocked or unavailable in this context.',
    };
  }

  let raw: string | null = null;
  try {
    raw = store.getItem(STORAGE_KEY);
  } catch (err) {
    return {
      status: 'error',
      errorKind: 'blocked',
      errorMessage: err instanceof Error ? err.message : 'Unable to read from localStorage.',
    };
  }

  if (raw === null) {
    return { status: 'empty' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      status: 'error',
      errorKind: 'corrupt',
      errorMessage: 'Saved data could not be parsed as valid JSON. Existing storage was left untouched.',
      rawCorruptData: raw,
    };
  }

  const validation = validatePaceState(parsed);
  if (!validation.ok) {
    return {
      status: 'error',
      errorKind: 'corrupt',
      errorMessage: `Saved data failed validation: ${validation.reason} Existing storage was left untouched.`,
      rawCorruptData: raw,
    };
  }

  return {
    status: 'ok',
    state: validation.state,
  };
}

export function saveStateToStorage(state: PaceState, storageObj?: Storage): StorageSaveResult {
  try {
    const store = storageObj ?? window.localStorage;
    const serialized = JSON.stringify(state);
    store.setItem(STORAGE_KEY, serialized);
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        err.code === 22 ||
        err.code === 1014);

    if (isQuota) {
      return {
        ok: false,
        errorKind: 'quota',
        errorMessage: 'Browser storage is full. Export a backup and clear old records to free space.',
      };
    }

    return {
      ok: false,
      errorKind: 'blocked',
      errorMessage:
        err instanceof Error
          ? err.message
          : 'Unable to save changes to browser localStorage.',
    };
  }
}

export function serializeBackupJson(state: PaceState): string {
  return JSON.stringify(state, null, 2);
}

export function parseAndValidateBackupJson(
  jsonText: string
): { ok: true; state: PaceState } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Backup file is not valid JSON.' };
  }
  const validated = validatePaceState(parsed);
  if (!validated.ok) {
    return { ok: false, error: validated.reason };
  }
  return { ok: true, state: validated.state };
}
