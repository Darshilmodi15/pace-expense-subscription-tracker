import {
  EXPENSE_CATEGORIES,
  STORAGE_SCHEMA_VERSION,
  type Account,
  type Bill,
  type BudgetsConfig,
  type BusinessWorkspaceState,
  type ExpenseCategory,
  type FontSizePreference,
  type LanguageCode,
  type PaceState,
  type PlanId,
  type SavingsGoal,
  type Subscription,
  type ThemePreference,
  type Transaction,
  type UserPreferences,
  type UserProfilePreview,
  type WorkspaceMode,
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

/**
 * Repository boundary abstracting persistence so a future backend/PostgreSQL adapter
 * can replace LocalStoragePaceRepository without rewriting UI screens.
 */
export interface PaceRepository {
  load(): StorageLoadResult;
  save(state: PaceState): StorageSaveResult;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  fontSize: 'md',
  language: 'en',
  todayOverride: null,
};

export const DEFAULT_PROFILE: UserProfilePreview = {
  name: 'Aarav Sharma',
  email: 'aarav@pace.demo',
  onboarded: true,
};

const EXPENSE_SET = new Set<string>(EXPENSE_CATEGORIES);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function validateTransaction(raw: unknown): Transaction | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;
  if (typeof raw.date !== 'string' || !isValidDateString(raw.date)) return null;
  if (raw.type !== 'expense' && raw.type !== 'income' && raw.type !== 'transfer') return null;

  if (raw.type === 'income') {
    if (raw.category !== 'Income') return null;
  } else if (raw.type === 'transfer') {
    if (raw.category !== 'Transfer') return null;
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
  const workspace: WorkspaceMode =
    raw.workspace === 'business' ? 'business' : 'personal';

  const tx: Transaction = {
    id: raw.id,
    date: raw.date,
    type: raw.type,
    category: raw.category as Transaction['category'],
    amountPaise: raw.amountPaise,
    note,
    recurring,
    workspace,
  };

  if (typeof raw.accountId === 'string' && raw.accountId) {
    tx.accountId = raw.accountId;
  }
  if (typeof raw.transferToAccountId === 'string' && raw.transferToAccountId) {
    tx.transferToAccountId = raw.transferToAccountId;
  }
  if (typeof raw.linkedSubscriptionId === 'string' && raw.linkedSubscriptionId) {
    tx.linkedSubscriptionId = raw.linkedSubscriptionId;
  }
  if (typeof raw.linkedRenewalDate === 'string' && isValidDateString(raw.linkedRenewalDate)) {
    tx.linkedRenewalDate = raw.linkedRenewalDate;
  }
  if (typeof raw.linkedBillId === 'string' && raw.linkedBillId) {
    tx.linkedBillId = raw.linkedBillId;
  }
  if (typeof raw.linkedInvoiceId === 'string' && raw.linkedInvoiceId) {
    tx.linkedInvoiceId = raw.linkedInvoiceId;
  }
  if (typeof raw.linkedExpenseRequestId === 'string' && raw.linkedExpenseRequestId) {
    tx.linkedExpenseRequestId = raw.linkedExpenseRequestId;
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

function createEmptyBusinessState(): BusinessWorkspaceState {
  return {
    organizationName: 'My Business Workspace',
    activeActorMemberId: 'member-owner',
    budgets: { overallMonthlyPaise: null, categories: {} },
    teamMembers: [
      {
        id: 'member-owner',
        name: 'Workspace Owner',
        email: 'owner@workspace.local',
        role: 'owner',
        department: 'Executive',
        status: 'active',
      },
    ],
    expenseRequests: [],
    invoices: [],
    contacts: [],
    auditLog: [],
  };
}

function validateAccounts(raw: unknown): Account[] {
  if (!Array.isArray(raw)) return [];
  const valid: Account[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    if (typeof item.id !== 'string' || typeof item.name !== 'string') continue;
    if (
      item.kind !== 'bank' &&
      item.kind !== 'cash' &&
      item.kind !== 'credit_card' &&
      item.kind !== 'investment'
    ) {
      continue;
    }
    if (typeof item.openingBalancePaise !== 'number' || !Number.isInteger(item.openingBalancePaise)) {
      continue;
    }
    valid.push({
      id: item.id,
      name: item.name,
      kind: item.kind,
      institution: typeof item.institution === 'string' ? item.institution : '',
      openingBalancePaise: item.openingBalancePaise,
      workspace: item.workspace === 'business' ? 'business' : 'personal',
      lastReconciledDate:
        typeof item.lastReconciledDate === 'string' && isValidDateString(item.lastReconciledDate)
          ? item.lastReconciledDate
          : undefined,
      reconciledBalancePaise:
        typeof item.reconciledBalancePaise === 'number' &&
        Number.isInteger(item.reconciledBalancePaise)
          ? item.reconciledBalancePaise
          : undefined,
    });
  }
  return valid;
}

function validateGoals(raw: unknown): SavingsGoal[] {
  if (!Array.isArray(raw)) return [];
  const valid: SavingsGoal[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    if (typeof item.id !== 'string' || typeof item.name !== 'string') continue;
    if (
      typeof item.targetAmountPaise !== 'number' ||
      !Number.isInteger(item.targetAmountPaise) ||
      item.targetAmountPaise <= 0
    ) {
      continue;
    }
    if (typeof item.targetDate !== 'string' || !isValidDateString(item.targetDate)) continue;
    const contributions = Array.isArray(item.contributions)
      ? item.contributions
          .filter(
            (c): c is Record<string, unknown> =>
              isPlainObject(c) &&
              typeof c.id === 'string' &&
              typeof c.date === 'string' &&
              isValidDateString(c.date) &&
              typeof c.amountPaise === 'number' &&
              Number.isInteger(c.amountPaise)
          )
          .map((c) => ({
            id: c.id as string,
            date: c.date as string,
            amountPaise: c.amountPaise as number,
            note: typeof c.note === 'string' ? c.note : '',
            accountId: typeof c.accountId === 'string' ? c.accountId : undefined,
          }))
      : [];
    valid.push({
      id: item.id,
      name: item.name,
      description: typeof item.description === 'string' ? item.description : '',
      targetAmountPaise: item.targetAmountPaise,
      targetDate: item.targetDate,
      monthlyCommitmentPaise:
        typeof item.monthlyCommitmentPaise === 'number' &&
        Number.isInteger(item.monthlyCommitmentPaise) &&
        item.monthlyCommitmentPaise >= 0
          ? item.monthlyCommitmentPaise
          : 0,
      contributions,
    });
  }
  return valid;
}

function validateBills(raw: unknown): Bill[] {
  if (!Array.isArray(raw)) return [];
  const valid: Bill[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    if (typeof item.id !== 'string' || typeof item.name !== 'string') continue;
    if (
      typeof item.amountPaise !== 'number' ||
      !Number.isInteger(item.amountPaise) ||
      item.amountPaise <= 0
    ) {
      continue;
    }
    if (typeof item.dueDate !== 'string' || !isValidDateString(item.dueDate)) continue;
    if (typeof item.category !== 'string' || !EXPENSE_SET.has(item.category)) continue;
    valid.push({
      id: item.id,
      name: item.name,
      amountPaise: item.amountPaise,
      dueDate: item.dueDate,
      category: item.category as ExpenseCategory,
      recurrence:
        item.recurrence === 'monthly' ||
        item.recurrence === 'quarterly' ||
        item.recurrence === 'yearly'
          ? item.recurrence
          : 'none',
      status: item.status === 'paid' ? 'paid' : 'unpaid',
      paidDate:
        typeof item.paidDate === 'string' && isValidDateString(item.paidDate)
          ? item.paidDate
          : undefined,
      linkedTransactionId:
        typeof item.linkedTransactionId === 'string' ? item.linkedTransactionId : undefined,
      workspace: item.workspace === 'business' ? 'business' : 'personal',
      note: typeof item.note === 'string' ? item.note : undefined,
    });
  }
  return valid;
}

function validateBusinessState(raw: unknown): BusinessWorkspaceState {
  if (!isPlainObject(raw)) {
    return buildDemoDataset(getTodayIST()).business;
  }
  const budgets = validateBudgets(raw.budgets) ?? { overallMonthlyPaise: null, categories: {} };
  return {
    organizationName:
      typeof raw.organizationName === 'string' && raw.organizationName.trim()
        ? raw.organizationName
        : 'Meridian Studio Pvt. Ltd.',
    activeActorMemberId:
      typeof raw.activeActorMemberId === 'string' ? raw.activeActorMemberId : '',
    budgets,
    teamMembers: Array.isArray(raw.teamMembers)
      ? (raw.teamMembers as BusinessWorkspaceState['teamMembers'])
      : [],
    expenseRequests: Array.isArray(raw.expenseRequests)
      ? (raw.expenseRequests as BusinessWorkspaceState['expenseRequests'])
      : [],
    invoices: Array.isArray(raw.invoices)
      ? (raw.invoices as BusinessWorkspaceState['invoices'])
      : [],
    contacts: Array.isArray(raw.contacts)
      ? (raw.contacts as BusinessWorkspaceState['contacts'])
      : [],
    auditLog: Array.isArray(raw.auditLog)
      ? (raw.auditLog as BusinessWorkspaceState['auditLog'])
      : [],
  };
}

export function validatePaceState(
  raw: unknown
): { ok: true; state: PaceState } | { ok: false; reason: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, reason: 'Root data is not a JSON object.' };
  }
  // Support seamless migration from v1 to v2 while rejecting unsupported versions
  if (raw.version !== 1 && raw.version !== STORAGE_SCHEMA_VERSION) {
    return {
      ok: false,
      reason: `Unsupported schema version (${String(raw.version)}). Expected version 1 or ${STORAGE_SCHEMA_VERSION}.`,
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

  const isV1Migration = raw.version === 1;
  const fallbackDemo = isV1Migration ? buildDemoDataset(getTodayIST()) : null;

  const accounts = Array.isArray(raw.accounts)
    ? validateAccounts(raw.accounts)
    : fallbackDemo?.accounts ?? [];

  const savingsGoals = Array.isArray(raw.savingsGoals)
    ? validateGoals(raw.savingsGoals)
    : fallbackDemo?.savingsGoals ?? [];

  const bills = Array.isArray(raw.bills)
    ? validateBills(raw.bills)
    : fallbackDemo?.bills ?? [];

  const business = isPlainObject(raw.business)
    ? validateBusinessState(raw.business)
    : fallbackDemo?.business ?? createEmptyBusinessState();

  const workspaceMode: WorkspaceMode =
    raw.workspaceMode === 'business' ? 'business' : 'personal';

  const planId: PlanId =
    raw.planId === 'free' ||
    raw.planId === 'personal_pro' ||
    raw.planId === 'business' ||
    raw.planId === 'enterprise'
      ? raw.planId
      : 'business';

  const profile: UserProfilePreview = isPlainObject(raw.profile)
    ? {
        name:
          typeof raw.profile.name === 'string' && raw.profile.name.trim()
            ? raw.profile.name
            : DEFAULT_PROFILE.name,
        email:
          typeof raw.profile.email === 'string' && raw.profile.email.trim()
            ? raw.profile.email
            : DEFAULT_PROFILE.email,
        onboarded: typeof raw.profile.onboarded === 'boolean' ? raw.profile.onboarded : true,
      }
    : { ...DEFAULT_PROFILE };

  const dismissedNotificationIds = Array.isArray(raw.dismissedNotificationIds)
    ? raw.dismissedNotificationIds.filter((x): x is string => typeof x === 'string')
    : [];

  return {
    ok: true,
    state: {
      version: STORAGE_SCHEMA_VERSION,
      transactions,
      subscriptions,
      budgets,
      accounts,
      savingsGoals,
      bills,
      business,
      workspaceMode,
      planId,
      profile,
      dismissedNotificationIds,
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
    accounts: demo.accounts,
    savingsGoals: demo.savingsGoals,
    bills: demo.bills,
    business: demo.business,
    workspaceMode: 'personal',
    planId: 'business', // Demo starts on Business preview tier so all capabilities can be explored; user can switch plans to test gating!
    profile: { ...DEFAULT_PROFILE },
    dismissedNotificationIds: [],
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
    accounts: [],
    savingsGoals: [],
    bills: [],
    business: createEmptyBusinessState(),
    workspaceMode: 'personal',
    planId: 'business',
    profile: { ...DEFAULT_PROFILE },
    dismissedNotificationIds: [],
    preferences: { ...preferences },
    initializedDemo: true,
  };
}

export function loadStateFromStorage(storageObj?: Storage): StorageLoadResult {
  let store: Storage;
  try {
    store = storageObj ?? window.localStorage;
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
      errorMessage:
        'Saved data could not be parsed as valid JSON. Existing storage was left untouched.',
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
        errorMessage:
          'Browser storage is full. Export a backup and clear old records to free space.',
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

export class LocalStoragePaceRepository implements PaceRepository {
  private readonly storage?: Storage;

  constructor(storage?: Storage) {
    this.storage = storage;
  }

  load(): StorageLoadResult {
    return loadStateFromStorage(this.storage);
  }

  save(state: PaceState): StorageSaveResult {
    return saveStateToStorage(state, this.storage);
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
