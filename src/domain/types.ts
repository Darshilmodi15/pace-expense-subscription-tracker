export const EXPENSE_CATEGORIES = [
  'Food',
  'Travel',
  'Rent',
  'Shopping',
  'Bills',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type IncomeCategory = 'Income';
export type TransactionCategory = ExpenseCategory | IncomeCategory;
export type TransactionType = 'expense' | 'income';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: TransactionCategory;
  amountPaise: number; // positive integer paise
  note: string;
  recurring: boolean;
  linkedSubscriptionId?: string;
  linkedRenewalDate?: string; // YYYY-MM-DD
}

export type BillingCycle = 'monthly' | 'yearly';
export type SubscriptionStatus = 'active' | 'paused';

export interface Subscription {
  id: string;
  name: string;
  amountPaise: number; // positive integer paise
  cycle: BillingCycle;
  category: ExpenseCategory;
  nextRenewalDate: string; // YYYY-MM-DD
  billingDay: number; // 1..31 original day of month
  status: SubscriptionStatus;
  paidRenewalDates: string[]; // YYYY-MM-DD[] already marked paid
}

export interface BudgetsConfig {
  overallMonthlyPaise: number | null;
  categories: Partial<Record<ExpenseCategory, number | null>>;
}

export type ThemePreference = 'dark' | 'light' | 'system';
export type FontSizePreference = 'sm' | 'md' | 'lg' | 'xl';
export type LanguageCode = 'en' | 'hi' | 'gu';

export interface UserPreferences {
  theme: ThemePreference;
  fontSize: FontSizePreference;
  language: LanguageCode;
  todayOverride: string | null; // YYYY-MM-DD or null to use live Asia/Kolkata today
}

export const STORAGE_SCHEMA_VERSION = 1;

export interface PaceState {
  version: number;
  transactions: Transaction[];
  subscriptions: Subscription[];
  budgets: BudgetsConfig;
  preferences: UserPreferences;
  initializedDemo: boolean;
}

export type NavScreen =
  | 'overview'
  | 'transactions'
  | 'subscriptions'
  | 'budgets'
  | 'analytics'
  | 'calendar'
  | 'settings';

export const APP_VERSION = '1.0.0';
