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
export type TransferCategory = 'Transfer';
export type TransactionCategory = ExpenseCategory | IncomeCategory | TransferCategory;
export type TransactionType = 'expense' | 'income' | 'transfer';

export type WorkspaceMode = 'personal' | 'business';
export type PlanId = 'free' | 'personal_pro' | 'business' | 'enterprise';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: TransactionCategory;
  amountPaise: number; // positive integer paise
  note: string;
  recurring: boolean;
  workspace?: WorkspaceMode; // defaults to 'personal'
  accountId?: string;
  transferToAccountId?: string;
  linkedSubscriptionId?: string;
  linkedRenewalDate?: string; // YYYY-MM-DD
  linkedBillId?: string;
  linkedInvoiceId?: string;
  linkedExpenseRequestId?: string;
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

export type AccountKind = 'bank' | 'cash' | 'credit_card' | 'investment';

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  institution: string;
  openingBalancePaise: number; // integer paise (can be negative for credit card opening dues)
  workspace: WorkspaceMode;
  lastReconciledDate?: string; // YYYY-MM-DD
  reconciledBalancePaise?: number;
}

export interface GoalContribution {
  id: string;
  date: string; // YYYY-MM-DD
  amountPaise: number; // positive = contribution, negative = withdrawal
  note: string;
  accountId?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  description: string;
  targetAmountPaise: number; // positive integer paise
  targetDate: string; // YYYY-MM-DD
  monthlyCommitmentPaise: number; // >= 0
  contributions: GoalContribution[];
}

export type BillRecurrence = 'none' | 'monthly' | 'quarterly' | 'yearly';
export type BillStatus = 'unpaid' | 'paid';

export interface Bill {
  id: string;
  name: string;
  amountPaise: number; // positive integer paise
  dueDate: string; // YYYY-MM-DD
  category: ExpenseCategory;
  recurrence: BillRecurrence;
  status: BillStatus;
  paidDate?: string;
  linkedTransactionId?: string;
  workspace: WorkspaceMode;
  note?: string;
}

export type BusinessRole =
  | 'owner'
  | 'org_admin'
  | 'finance_admin'
  | 'finance_manager'
  | 'accountant'
  | 'approver'
  | 'employee'
  | 'viewer';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: BusinessRole;
  department: string;
  status: 'active' | 'invited';
}

export type ExpenseApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface BusinessExpenseRequest {
  id: string;
  date: string; // YYYY-MM-DD
  submittedByMemberId: string;
  category: ExpenseCategory;
  amountPaise: number;
  vendorName: string;
  department: string;
  note: string;
  status: ExpenseApprovalStatus;
  reviewedByMemberId?: string;
  reviewedDate?: string;
  reviewComment?: string;
  linkedTransactionId?: string;
}

export type InvoiceDirection = 'receivable' | 'payable';
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  direction: InvoiceDirection;
  contactId: string;
  contactName: string;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  amountPaise: number;
  status: InvoiceStatus;
  paidDate?: string;
  linkedTransactionId?: string;
  note: string;
}

export type ContactType = 'customer' | 'vendor';

export interface ContactRecord {
  id: string;
  type: ContactType;
  name: string;
  email: string;
  gstin?: string;
  paymentTermsDays: number;
  notes: string;
}

export interface AuditEvent {
  id: string;
  timestampIso: string;
  actorName: string;
  actorRole: BusinessRole | 'personal_user';
  workspace: WorkspaceMode;
  action: string;
  targetType:
    | 'transaction'
    | 'account'
    | 'budget'
    | 'subscription'
    | 'bill'
    | 'goal'
    | 'expense_request'
    | 'invoice'
    | 'contact'
    | 'team'
    | 'plan';
  targetId: string;
  summary: string;
}

export interface BusinessWorkspaceState {
  organizationName: string;
  activeActorMemberId: string;
  budgets: BudgetsConfig;
  teamMembers: TeamMember[];
  expenseRequests: BusinessExpenseRequest[];
  invoices: Invoice[];
  contacts: ContactRecord[];
  auditLog: AuditEvent[];
}

export interface UserProfilePreview {
  name: string;
  email: string;
  onboarded: boolean;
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

export const STORAGE_SCHEMA_VERSION = 2;

export interface PaceState {
  version: number;
  transactions: Transaction[];
  subscriptions: Subscription[];
  budgets: BudgetsConfig;
  accounts: Account[];
  savingsGoals: SavingsGoal[];
  bills: Bill[];
  business: BusinessWorkspaceState;
  workspaceMode: WorkspaceMode;
  planId: PlanId;
  profile: UserProfilePreview;
  dismissedNotificationIds: string[];
  preferences: UserPreferences;
  initializedDemo: boolean;
}

export type NavScreen =
  | 'overview'
  | 'transactions'
  | 'accounts'
  | 'budgets'
  | 'subscriptions'
  | 'bills'
  | 'goals'
  | 'analytics'
  | 'calendar'
  | 'reports'
  | 'business_overview'
  | 'business_approvals'
  | 'business_invoices'
  | 'business_team'
  | 'settings';

export const APP_VERSION = '2.0.0';
