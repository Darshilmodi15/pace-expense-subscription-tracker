import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  type Account,
  type Bill,
  type BudgetsConfig,
  type BusinessExpenseRequest,
  type BusinessRole,
  type ContactRecord,
  type ExpenseCategory,
  type FontSizePreference,
  type Invoice,
  type LanguageCode,
  type NavScreen,
  type PaceState,
  type PlanId,
  type SavingsGoal,
  type Subscription,
  type ThemePreference,
  type Transaction,
  type WorkspaceMode,
} from '../domain/types';
import { getMonthKey, getTodayIST, isValidDateString, parseDateParts } from '../domain/dates';
import { formatINR } from '../domain/money';
import {
  calculateSafeToSpend,
  evaluateAllBudgets,
  type AllBudgetsSummary,
  type SafeToSpendSummary,
} from '../domain/budgets';
import {
  calculateMonthlyBurn,
  calculateYearlyCommitment,
  getMonthlyEquivalentPaise,
  getUpcomingOrOverdueRenewals,
  markSubscriptionPaid,
  reapplySubscriptionOnExpenseRestore,
  revertSubscriptionOnExpenseDelete,
  type SubscriptionRenewalInfo,
} from '../domain/subscriptions';
import { calculateMonthEndForecast, type MonthEndForecast } from '../domain/forecast';
import { calculateAnalytics, type AnalyticsSummary } from '../domain/analytics';
import {
  calculateAccountBalances,
  validateTransferInput,
  type WorkspaceAccountsOverview,
} from '../domain/accounts';
import { evaluateAllSavingsGoals, type AllGoalsSummary } from '../domain/goals';
import { markBillPaid } from '../domain/bills';
import {
  calculateBusinessSummary,
  markInvoicePaid,
  reviewBusinessExpenseRequest,
  type BusinessFinancialSummary,
} from '../domain/business';
import {
  deriveWorkspaceNotifications,
  type DerivedNotification,
} from '../domain/notifications';
import {
  buildScenarioDataset,
  mergeDemoDataset,
  type DemoScenarioPreset,
} from '../domain/demo';
import {
  calculateFinancialHealthScore,
  type FinancialHealthSummary,
} from '../domain/smartParser';
import {
  createEmptyState,
  createInitialDemoState,
  DEFAULT_PREFERENCES,
  LocalStoragePaceRepository,
  type StorageErrorKind,
} from '../storage/storage';
import { translate, type TranslationDictionary } from '../i18n/translations';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}

export interface StorageAlertState {
  kind: StorageErrorKind;
  message: string;
  rawCorruptData?: string;
}

export type AppViewMode = 'landing' | 'workspace';

export interface DemoChecklistState {
  safeToSpend: boolean;
  forecast: boolean;
  markPaid: boolean;
  carryOver: boolean;
  timeTravel: boolean;
  csvOrRbac: boolean;
}

export type QuickAddPrefill = Partial<Omit<Transaction, 'id'>>;
export type SubscriptionPrefill = Partial<Omit<Subscription, 'id' | 'paidRenewalDates' | 'billingDay'>>;

interface AppContextValue {
  state: PaceState;
  today: string;
  isSimulatedDate: boolean;
  resolvedTheme: 'dark' | 'light';
  appView: AppViewMode;
  setAppView: (view: AppViewMode) => void;
  enterWorkspace: (mode?: WorkspaceMode, targetScreen?: NavScreen) => void;
  workspaceMode: WorkspaceMode;
  setWorkspaceMode: (mode: WorkspaceMode) => void;
  activeScreen: NavScreen;
  setActiveScreen: (screen: NavScreen) => void;
  transactionCategoryPreset: ExpenseCategory | null;
  navigateToTransactionsFiltered: (category: ExpenseCategory | null) => void;
  clearTransactionCategoryPreset: () => void;

  // Derived domain models (scoped to active workspace!)
  scopedTransactions: Transaction[];
  activeBudgets: BudgetsConfig;
  safeToSpend: SafeToSpendSummary;
  forecast: MonthEndForecast;
  budgetsSummary: AllBudgetsSummary;
  analytics: AnalyticsSummary;
  healthSummary: FinancialHealthSummary;
  monthlyBurnPaise: number;
  yearlyCommitmentPaise: number;
  upcomingRenewals: Array<{ subscription: Subscription; info: SubscriptionRenewalInfo }>;
  accountsOverview: WorkspaceAccountsOverview;
  goalsSummary: AllGoalsSummary;
  businessSummary: BusinessFinancialSummary;
  notifications: DerivedNotification[];

  // Modals & Drawers
  quickAddOpen: boolean;
  editingTransaction: Transaction | null;
  quickAddPrefill: QuickAddPrefill | null;
  openQuickAdd: (tx?: Transaction | null, prefill?: QuickAddPrefill | null) => void;
  closeQuickAdd: () => void;

  subscriptionModalOpen: boolean;
  editingSubscription: Subscription | null;
  subscriptionPrefill: SubscriptionPrefill | null;
  openSubscriptionModal: (sub?: Subscription | null, prefill?: SubscriptionPrefill | null) => void;
  closeSubscriptionModal: () => void;

  csvModalOpen: boolean;
  openCsvModal: () => void;
  closeCsvModal: () => void;

  searchModalOpen: boolean;
  openSearchModal: () => void;
  closeSearchModal: () => void;

  affordabilityOpen: boolean;
  openAffordability: () => void;
  closeAffordability: () => void;

  notificationsOpen: boolean;
  setNotificationsOpen: (open: boolean) => void;
  dismissNotification: (id: string) => void;
  clearAllNotifications: () => void;

  // v3.0 Interactive UX: Privacy Blur, Cautious Toggle, Guided Tour & Demo Hub
  privacyBlur: boolean;
  togglePrivacyBlur: () => void;
  cautiousMode: boolean;
  setCautiousMode: (v: boolean) => void;
  tourOpen: boolean;
  tourStep: number;
  tourAutoPlay: boolean;
  startTour: (autoPlay?: boolean) => void;
  closeTour: () => void;
  setTourStep: (step: number) => void;
  setTourAutoPlay: (autoPlay: boolean) => void;
  checklist: DemoChecklistState;
  markChecklistItem: (key: keyof DemoChecklistState) => void;
  applyScenarioPreset: (preset: DemoScenarioPreset, enterApp?: boolean) => void;

  // Transactions
  saveTransaction: (txInput: Omit<Transaction, 'id'>, existingId?: string) => void;
  deleteTransaction: (id: string) => void;
  bulkDeleteTransactions: (ids: string[]) => void;
  bulkUpdateTransactionCategory: (ids: string[], category: ExpenseCategory) => void;
  importTransactions: (newTxs: Transaction[]) => void;

  // Subscriptions
  saveSubscription: (
    subInput: Omit<Subscription, 'id' | 'paidRenewalDates' | 'billingDay'>,
    existingId?: string
  ) => void;
  deleteSubscription: (id: string) => void;
  togglePauseSubscription: (id: string) => void;
  paySubscriptionNow: (id: string) => boolean;

  // Budgets
  updateBudgets: (budgets: BudgetsConfig) => void;

  // Accounts & Transfers
  saveAccount: (accInput: Omit<Account, 'id'>, existingId?: string) => void;
  deleteAccount: (id: string) => void;
  reconcileAccount: (id: string, statementBalancePaise: number) => void;
  recordAccountTransfer: (params: {
    fromAccountId: string;
    toAccountId: string;
    amountPaise: number;
    date: string;
    note: string;
  }) => boolean;

  // Savings Goals
  saveGoal: (goalInput: Omit<SavingsGoal, 'id' | 'contributions'>, existingId?: string) => void;
  deleteGoal: (id: string) => void;
  addGoalContribution: (goalId: string, amountPaise: number, date: string, note: string) => void;

  // Bills
  saveBill: (billInput: Omit<Bill, 'id'>, existingId?: string) => void;
  deleteBill: (id: string) => void;
  payBillNow: (id: string) => boolean;

  // Business Workspace
  setActiveBusinessActor: (memberId: string) => void;
  submitBusinessExpense: (input: {
    date: string;
    category: ExpenseCategory;
    amountPaise: number;
    vendorName: string;
    department: string;
    note: string;
  }) => void;
  reviewExpenseRequest: (requestId: string, decision: 'approved' | 'rejected', comment: string) => boolean;
  saveInvoice: (invInput: Omit<Invoice, 'id'>, existingId?: string) => void;
  deleteInvoice: (invoiceId: string) => void;
  settleInvoiceNow: (invoiceId: string) => boolean;
  saveContact: (contactInput: Omit<ContactRecord, 'id'>, existingId?: string) => void;
  deleteContact: (contactId: string) => void;
  addTeamMember: (input: { name: string; email: string; role: BusinessRole; department: string }) => void;
  updateTeamMemberRole: (memberId: string, role: BusinessRole) => void;
  removeTeamMember: (memberId: string) => void;

  // Entitlements / Onboarding / Preferences
  setPlanPreview: (planId: PlanId) => void;
  completeOnboarding: (opts: {
    name: string;
    email: string;
    workspace: WorkspaceMode;
    language: LanguageCode;
    theme: ThemePreference;
    startMode: 'demo' | 'blank';
  }) => void;
  setTheme: (theme: ThemePreference) => void;
  setFontSize: (fontSize: FontSizePreference) => void;
  setLanguage: (lang: LanguageCode) => void;
  setTodayOverride: (dateStr: string | null) => void;
  resetPreferences: () => void;

  loadDemoData: () => void;
  clearAllData: () => void;
  restoreBackupState: (restored: PaceState) => void;

  // Storage alert & toasts
  storageAlert: StorageAlertState | null;
  dismissStorageAlert: () => void;
  resetCorruptStorageWithDemo: () => void;
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;

  t: (key: keyof TranslationDictionary, vars?: Record<string, string | number>) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getNowISTIso(dateStr: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const hh = parts.find((p) => p.type === 'hour')?.value ?? '12';
    const mm = parts.find((p) => p.type === 'minute')?.value ?? '00';
    const ss = parts.find((p) => p.type === 'second')?.value ?? '00';
    return `${dateStr}T${hh}:${mm}:${ss}+05:30`;
  } catch {
    return `${dateStr}T12:00:00+05:30`;
  }
}

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function getInitialAppView(): AppViewMode {
  if (typeof window === 'undefined') return 'workspace';
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1' || params.get('app') === '1' || params.get('tour') === '1') {
    return 'workspace';
  }
  return 'landing';
}

function getInitialTourOpen(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('tour') === '1';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const repository = useMemo(() => new LocalStoragePaceRepository(), []);
  const initialLoad = useMemo(() => repository.load(), [repository]);

  const [storageAlert, setStorageAlert] = useState<StorageAlertState | null>(() => {
    if (initialLoad.status === 'error' && initialLoad.errorKind) {
      return {
        kind: initialLoad.errorKind,
        message: initialLoad.errorMessage ?? 'Storage error',
        rawCorruptData: initialLoad.rawCorruptData,
      };
    }
    return null;
  });

  const [persistenceLocked, setPersistenceLocked] = useState<boolean>(
    () => initialLoad.status === 'error' && initialLoad.errorKind === 'corrupt'
  );

  const [state, setState] = useState<PaceState>(() => {
    if (initialLoad.status === 'ok' && initialLoad.state) {
      return initialLoad.state;
    }
    if (initialLoad.status === 'empty') {
      const demoState = createInitialDemoState();
      repository.save(demoState);
      return demoState;
    }
    if (initialLoad.status === 'error' && initialLoad.errorKind === 'corrupt') {
      return createEmptyState(DEFAULT_PREFERENCES);
    }
    return createInitialDemoState();
  });

  const [appView, setAppView] = useState<AppViewMode>(() => getInitialAppView());
  const [activeScreen, setActiveScreen] = useState<NavScreen>('overview');
  const [transactionCategoryPreset, setTransactionCategoryPreset] =
    useState<ExpenseCategory | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [quickAddPrefill, setQuickAddPrefill] = useState<QuickAddPrefill | null>(null);
  const [subscriptionModalOpen, setSubscriptionModalOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  const [subscriptionPrefill, setSubscriptionPrefill] = useState<SubscriptionPrefill | null>(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [affordabilityOpen, setAffordabilityOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemPrefersDark());

  // v3.0 Interactive UX states
  const [privacyBlur, setPrivacyBlur] = useState(false);
  const [cautiousMode, setCautiousMode] = useState(false);
  const [tourOpen, setTourOpen] = useState<boolean>(() => getInitialTourOpen());
  const [tourStep, setTourStep] = useState(0);
  const [tourAutoPlay, setTourAutoPlay] = useState(false);
  const [checklist, setChecklist] = useState<DemoChecklistState>({
    safeToSpend: false,
    forecast: false,
    markPaid: false,
    carryOver: false,
    timeTravel: false,
    csvOrRbac: false,
  });

  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const lang = state.preferences.language;
  const workspaceMode = state.workspaceMode;

  const t = useCallback(
    (key: keyof TranslationDictionary, vars?: Record<string, string | number>) =>
      translate(lang, key, vars),
    [lang]
  );

  const markChecklistItem = useCallback((key: keyof DemoChecklistState) => {
    setChecklist((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Stack up to 3 toasts so active Undo toasts are never silently overwritten
  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = generateId('toast');
      setToasts((prev) => {
        const next = [...prev, { ...toast, id }];
        if (next.length > 3) {
          const evicted = next.shift();
          if (evicted) {
            const oldTimer = toastTimersRef.current.get(evicted.id);
            if (oldTimer) {
              window.clearTimeout(oldTimer);
              toastTimersRef.current.delete(evicted.id);
            }
          }
        }
        return next;
      });
      const duration = toast.onAction ? 6500 : 3500;
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, duration);
      toastTimersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  // Persist changes via PaceRepository boundary
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (persistenceLocked) return;
    const res = repository.save(state);
    if (!res.ok && res.errorKind) {
      setStorageAlert({
        kind: res.errorKind,
        message: res.errorMessage ?? 'Could not save to browser storage.',
      });
    }
  }, [state, persistenceLocked, repository]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'dark' | 'light' =
    state.preferences.theme === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : state.preferences.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-font-size', state.preferences.fontSize);
    root.setAttribute('lang', state.preferences.language);
    root.setAttribute('data-privacy-blur', String(privacyBlur));
  }, [resolvedTheme, state.preferences.fontSize, state.preferences.language, privacyBlur]);

  // Auto-mark checklist items on navigation to key screens
  useEffect(() => {
    if (appView !== 'workspace') return;
    if (activeScreen === 'overview') {
      markChecklistItem('safeToSpend');
      markChecklistItem('forecast');
    } else if (activeScreen === 'budgets') {
      markChecklistItem('carryOver');
    } else if (activeScreen === 'business_approvals') {
      markChecklistItem('csvOrRbac');
    }
  }, [appView, activeScreen, markChecklistItem]);

  const togglePrivacyBlur = useCallback(() => {
    setPrivacyBlur((prev) => {
      const next = !prev;
      pushToast({
        message: next ? t('privacyBlurOn') : t('privacyBlurOff'),
        tone: 'info',
      });
      return next;
    });
  }, [pushToast, t]);

  // Global keyboard shortcuts: N for Quick Add, Cmd/Ctrl+K for Command Palette, Shift+P for Privacy Blur
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (appView !== 'workspace') return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'p') {
        if (!isTyping) {
          e.preventDefault();
          togglePrivacyBlur();
        }
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.key !== 'n' && e.key !== 'N') return;
      if (isTyping) return;
      if (quickAddOpen || subscriptionModalOpen || csvModalOpen || searchModalOpen || affordabilityOpen) return;

      e.preventDefault();
      setEditingTransaction(null);
      setQuickAddPrefill(null);
      setQuickAddOpen(true);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appView, quickAddOpen, subscriptionModalOpen, csvModalOpen, searchModalOpen, affordabilityOpen, togglePrivacyBlur]);

  const today = useMemo(() => {
    if (
      state.preferences.todayOverride &&
      isValidDateString(state.preferences.todayOverride)
    ) {
      return state.preferences.todayOverride;
    }
    return getTodayIST();
  }, [state.preferences.todayOverride]);

  const isSimulatedDate = Boolean(state.preferences.todayOverride);
  const currentMonthKey = useMemo(() => getMonthKey(today), [today]);

  // Workspace-scoped financial data
  const scopedTransactions = useMemo(
    () =>
      state.transactions.filter(
        (tx) => (tx.workspace ?? 'personal') === workspaceMode
      ),
    [state.transactions, workspaceMode]
  );

  const activeBudgets = useMemo(
    () => (workspaceMode === 'personal' ? state.budgets : state.business.budgets),
    [workspaceMode, state.budgets, state.business.budgets]
  );

  const activeSubsForWorkspace = useMemo(
    () => (workspaceMode === 'personal' ? state.subscriptions : []),
    [workspaceMode, state.subscriptions]
  );

  const safeToSpend = useMemo(
    () =>
      calculateSafeToSpend(
        scopedTransactions,
        activeSubsForWorkspace,
        activeBudgets,
        today,
        today
      ),
    [scopedTransactions, activeSubsForWorkspace, activeBudgets, today]
  );

  const forecast = useMemo(
    () =>
      calculateMonthEndForecast(
        scopedTransactions,
        activeSubsForWorkspace,
        activeBudgets,
        today
      ),
    [scopedTransactions, activeSubsForWorkspace, activeBudgets, today]
  );

  const budgetsSummary = useMemo(
    () => evaluateAllBudgets(scopedTransactions, activeBudgets, currentMonthKey, today),
    [scopedTransactions, activeBudgets, currentMonthKey, today]
  );

  const analytics = useMemo(
    () => calculateAnalytics(scopedTransactions, today, 6, today),
    [scopedTransactions, today]
  );

  const healthSummary = useMemo(
    () =>
      calculateFinancialHealthScore({
        transactions: scopedTransactions,
        subscriptions: activeSubsForWorkspace,
        budgets: activeBudgets,
        today,
      }),
    [scopedTransactions, activeSubsForWorkspace, activeBudgets, today]
  );

  const monthlyBurnPaise = useMemo(
    () => calculateMonthlyBurn(state.subscriptions),
    [state.subscriptions]
  );

  const yearlyCommitmentPaise = useMemo(
    () => calculateYearlyCommitment(state.subscriptions),
    [state.subscriptions]
  );

  const upcomingRenewals = useMemo(
    () =>
      getUpcomingOrOverdueRenewals(
        state.subscriptions,
        today,
        state.transactions.filter((tx) => (tx.workspace ?? 'personal') === 'personal')
      ),
    [state.subscriptions, today, state.transactions]
  );

  const accountsOverview = useMemo(
    () => calculateAccountBalances(state.accounts, scopedTransactions, workspaceMode),
    [state.accounts, scopedTransactions, workspaceMode]
  );

  const goalsSummary = useMemo(
    () => evaluateAllSavingsGoals(state.savingsGoals, today),
    [state.savingsGoals, today]
  );

  const businessSummary = useMemo(
    () => calculateBusinessSummary(state.business, today),
    [state.business, today]
  );

  const notifications = useMemo(
    () => deriveWorkspaceNotifications(state, today, workspaceMode),
    [state, today, workspaceMode]
  );

  const setWorkspaceMode = useCallback((mode: WorkspaceMode) => {
    setState((prev) => ({ ...prev, workspaceMode: mode }));
    setActiveScreen(mode === 'business' ? 'business_overview' : 'overview');
  }, []);

  const enterWorkspace = useCallback(
    (mode?: WorkspaceMode, targetScreen?: NavScreen) => {
      if (mode) {
        setState((prev) => ({ ...prev, workspaceMode: mode }));
        setActiveScreen(
          targetScreen ?? (mode === 'business' ? 'business_overview' : 'overview')
        );
      } else if (targetScreen) {
        setActiveScreen(targetScreen);
      }
      setAppView('workspace');
    },
    []
  );

  const startTour = useCallback((autoPlay = false) => {
    setAppView('workspace');
    setState((prev) => ({ ...prev, workspaceMode: 'personal' }));
    setActiveScreen('overview');
    setTourStep(0);
    setTourAutoPlay(autoPlay);
    setTourOpen(true);
  }, []);

  const closeTour = useCallback(() => {
    setTourOpen(false);
    setTourAutoPlay(false);
    try {
      window.localStorage.setItem('pace_tour_completed', 'true');
    } catch {
      // ignore storage errors
    }
  }, []);

  const applyScenarioPreset = useCallback(
    (preset: DemoScenarioPreset, enterApp = true) => {
      setPersistenceLocked(false);
      const liveDate = state.preferences.todayOverride ?? getTodayIST();
      const dataset = buildScenarioDataset(preset, liveDate);
      const nextWorkspace: WorkspaceMode =
        preset === 'business_approvals' ? 'business' : 'personal';

      setState((prev) => ({
        ...prev,
        transactions: dataset.transactions,
        subscriptions: dataset.subscriptions,
        budgets: dataset.budgets,
        accounts: dataset.accounts,
        savingsGoals: dataset.savingsGoals,
        bills: dataset.bills,
        business: dataset.business,
        workspaceMode: nextWorkspace,
        dismissedNotificationIds: [],
        initializedDemo: true,
      }));

      if (enterApp) {
        setAppView('workspace');
        if (preset === 'business_approvals') {
          setActiveScreen('business_approvals');
        } else if (preset === 'renewal_storm') {
          setActiveScreen('subscriptions');
        } else {
          setActiveScreen('overview');
        }
      }

      const labels: Record<DemoScenarioPreset, string> = {
        healthy: 'Loaded Healthy Month scenario.',
        overspend: 'Loaded Overspend Crisis scenario — early warnings active!',
        renewal_storm: 'Loaded Renewal Storm scenario — 5+ urgent renewals due!',
        empty: 'Switched to Empty State — ready for fresh entries.',
        business_approvals: 'Loaded Business Approvals & RBAC scenario.',
      };
      pushToast({ message: labels[preset], tone: preset === 'overspend' ? 'warning' : 'success' });
    },
    [state.preferences.todayOverride, pushToast]
  );

  const navigateToTransactionsFiltered = useCallback((category: ExpenseCategory | null) => {
    setTransactionCategoryPreset(category);
    setActiveScreen('transactions');
  }, []);

  const clearTransactionCategoryPreset = useCallback(() => {
    setTransactionCategoryPreset(null);
  }, []);

  // Modal controls
  const openQuickAdd = useCallback(
    (tx: Transaction | null = null, prefill: QuickAddPrefill | null = null) => {
      setEditingTransaction(tx);
      setQuickAddPrefill(prefill);
      setQuickAddOpen(true);
    },
    []
  );

  const closeQuickAdd = useCallback(() => {
    setQuickAddOpen(false);
    setEditingTransaction(null);
    setQuickAddPrefill(null);
  }, []);

  const openSubscriptionModal = useCallback(
    (sub: Subscription | null = null, prefill: SubscriptionPrefill | null = null) => {
      setEditingSubscription(sub);
      setSubscriptionPrefill(prefill);
      setSubscriptionModalOpen(true);
    },
    []
  );

  const closeSubscriptionModal = useCallback(() => {
    setSubscriptionModalOpen(false);
    setEditingSubscription(null);
    setSubscriptionPrefill(null);
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      dismissedNotificationIds: prev.dismissedNotificationIds.includes(id)
        ? prev.dismissedNotificationIds
        : [...prev.dismissedNotificationIds, id],
    }));
  }, []);

  const clearAllNotifications = useCallback(() => {
    const ids = notifications.map((n) => n.id);
    setState((prev) => ({
      ...prev,
      dismissedNotificationIds: Array.from(
        new Set([...prev.dismissedNotificationIds, ...ids])
      ),
    }));
  }, [notifications]);

  // Transaction CRUD + Undo (reverts linked subscriptions, bills, invoices & expense requests cleanly!)
  const saveTransaction = useCallback(
    (txInput: Omit<Transaction, 'id'>, existingId?: string) => {
      setState((prev) => {
        const ws = txInput.workspace ?? prev.workspaceMode;
        if (existingId) {
          return {
            ...prev,
            transactions: prev.transactions.map((item) =>
              item.id === existingId ? { ...item, ...txInput, workspace: ws } : item
            ),
          };
        }
        const created: Transaction = {
          ...txInput,
          workspace: ws,
          id: generateId('tx'),
        };
        return {
          ...prev,
          transactions: [created, ...prev.transactions],
        };
      });
      pushToast({ message: t('transactionSavedToast'), tone: 'success' });
    },
    [pushToast, t]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      const target = state.transactions.find((item) => item.id === id);
      if (!target) return;

      // Capture snapshots of linked records for exact Undo restoration
      const linkedBillSnap = target.linkedBillId
        ? state.bills.find((b) => b.id === target.linkedBillId)
        : undefined;
      const linkedInvoiceSnap = target.linkedInvoiceId
        ? state.business.invoices.find((inv) => inv.id === target.linkedInvoiceId)
        : undefined;
      const linkedReqSnap = target.linkedExpenseRequestId
        ? state.business.expenseRequests.find((r) => r.id === target.linkedExpenseRequestId)
        : undefined;

      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((item) => item.id !== id),
        subscriptions: revertSubscriptionOnExpenseDelete(prev.subscriptions, target),
        bills: target.linkedBillId
          ? prev.bills.map((b) =>
              b.id === target.linkedBillId
                ? { ...b, status: 'unpaid', paidDate: undefined, linkedTransactionId: undefined }
                : b
            )
          : prev.bills,
        business: {
          ...prev.business,
          invoices: target.linkedInvoiceId
            ? prev.business.invoices.map((inv) =>
                inv.id === target.linkedInvoiceId
                  ? {
                      ...inv,
                      status: inv.dueDate < today ? 'overdue' : 'sent',
                      paidDate: undefined,
                      linkedTransactionId: undefined,
                    }
                  : inv
              )
            : prev.business.invoices,
          expenseRequests: target.linkedExpenseRequestId
            ? prev.business.expenseRequests.map((req) =>
                req.id === target.linkedExpenseRequestId
                  ? {
                      ...req,
                      status: 'pending',
                      reviewedByMemberId: undefined,
                      reviewedDate: undefined,
                      linkedTransactionId: undefined,
                    }
                  : req
              )
            : prev.business.expenseRequests,
        },
      }));

      pushToast({
        message: t('transactionDeletedToast'),
        tone: 'info',
        actionLabel: t('undo'),
        onAction: () => {
          setState((prev) => {
            if (prev.transactions.some((x) => x.id === target.id)) return prev;
            return {
              ...prev,
              transactions: [target, ...prev.transactions],
              subscriptions: reapplySubscriptionOnExpenseRestore(prev.subscriptions, target),
              bills: linkedBillSnap
                ? prev.bills.map((b) => (b.id === linkedBillSnap.id ? linkedBillSnap : b))
                : prev.bills,
              business: {
                ...prev.business,
                invoices: linkedInvoiceSnap
                  ? prev.business.invoices.map((inv) =>
                      inv.id === linkedInvoiceSnap.id ? linkedInvoiceSnap : inv
                    )
                  : prev.business.invoices,
                expenseRequests: linkedReqSnap
                  ? prev.business.expenseRequests.map((req) =>
                      req.id === linkedReqSnap.id ? linkedReqSnap : req
                    )
                  : prev.business.expenseRequests,
              },
            };
          });
          pushToast({ message: t('transactionRestoredToast'), tone: 'success' });
        },
      });
    },
    [state.transactions, state.bills, state.business.invoices, state.business.expenseRequests, today, pushToast, t]
  );

  const bulkDeleteTransactions = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      const removed = state.transactions.filter((tx) => idSet.has(tx.id));
      if (removed.length === 0) return;

      const prevSubsSnap = state.subscriptions;
      const prevBillsSnap = state.bills;

      setState((prev) => {
        let nextSubs = prev.subscriptions;
        const linkedBillIds = new Set<string>();
        for (const tx of removed) {
          nextSubs = revertSubscriptionOnExpenseDelete(nextSubs, tx);
          if (tx.linkedBillId) linkedBillIds.add(tx.linkedBillId);
        }
        return {
          ...prev,
          transactions: prev.transactions.filter((tx) => !idSet.has(tx.id)),
          subscriptions: nextSubs,
          bills:
            linkedBillIds.size > 0
              ? prev.bills.map((b) =>
                  linkedBillIds.has(b.id)
                    ? { ...b, status: 'unpaid', paidDate: undefined, linkedTransactionId: undefined }
                    : b
                )
              : prev.bills,
        };
      });

      pushToast({
        message: `Deleted ${removed.length} transactions.`,
        tone: 'info',
        actionLabel: t('undo'),
        onAction: () => {
          setState((prev) => ({
            ...prev,
            transactions: [...removed, ...prev.transactions],
            subscriptions: prevSubsSnap,
            bills: prevBillsSnap,
          }));
          pushToast({ message: `Restored ${removed.length} transactions.`, tone: 'success' });
        },
      });
    },
    [state.transactions, state.subscriptions, state.bills, pushToast, t]
  );

  const bulkUpdateTransactionCategory = useCallback(
    (ids: string[], category: ExpenseCategory) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((tx) =>
          idSet.has(tx.id) && tx.type === 'expense' ? { ...tx, category } : tx
        ),
      }));
      pushToast({
        message: `Updated category to ${category} for selected expenses.`,
        tone: 'success',
      });
    },
    [pushToast]
  );

  const importTransactions = useCallback(
    (newTxs: Transaction[]) => {
      if (newTxs.length === 0) return;
      setState((prev) => ({
        ...prev,
        transactions: [
          ...newTxs.map((tx) => ({ ...tx, workspace: tx.workspace ?? prev.workspaceMode })),
          ...prev.transactions,
        ],
      }));
      markChecklistItem('csvOrRbac');
    },
    [markChecklistItem]
  );

  // Subscription CRUD + Pause/Resume + Mark Paid
  const saveSubscription = useCallback(
    (
      subInput: Omit<Subscription, 'id' | 'paidRenewalDates' | 'billingDay'>,
      existingId?: string
    ) => {
      const parsedDay = parseDateParts(subInput.nextRenewalDate)?.day ?? 1;
      setState((prev) => {
        if (existingId) {
          return {
            ...prev,
            subscriptions: prev.subscriptions.map((item) => {
              if (item.id !== existingId) return item;
              const dateChanged = item.nextRenewalDate !== subInput.nextRenewalDate;
              return {
                ...item,
                ...subInput,
                billingDay: dateChanged ? parsedDay : item.billingDay,
              };
            }),
          };
        }
        const created: Subscription = {
          ...subInput,
          id: generateId('sub'),
          billingDay: parsedDay,
          paidRenewalDates: [],
        };
        return {
          ...prev,
          subscriptions: [created, ...prev.subscriptions],
        };
      });
      pushToast({ message: t('subscriptionSavedToast'), tone: 'success' });
    },
    [pushToast, t]
  );

  const deleteSubscription = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.filter((item) => item.id !== id),
      }));
      pushToast({ message: t('subscriptionDeletedToast'), tone: 'info' });
    },
    [pushToast, t]
  );

  const togglePauseSubscription = useCallback(
    (id: string) => {
      const target = state.subscriptions.find((s) => s.id === id);
      if (!target) return;
      const nextStatus = target.status === 'active' ? 'paused' : 'active';

      setState((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) =>
          s.id === id ? { ...s, status: nextStatus } : s
        ),
      }));

      if (nextStatus === 'paused') {
        const monthlyEq = getMonthlyEquivalentPaise(target);
        pushToast({
          message: t('monthlySavingToast', {
            name: target.name,
            amount: formatINR(monthlyEq, { lang }),
          }),
          tone: 'success',
        });
      } else {
        pushToast({
          message: t('subscriptionResumedToast', { name: target.name }),
          tone: 'info',
        });
      }
    },
    [state.subscriptions, pushToast, t, lang]
  );

  const paySubscriptionNow = useCallback(
    (id: string): boolean => {
      const target = state.subscriptions.find((s) => s.id === id);
      if (!target) return false;

      const personalTxs = state.transactions.filter(
        (tx) => (tx.workspace ?? 'personal') === 'personal'
      );
      const result = markSubscriptionPaid(
        target,
        today,
        personalTxs,
        generateId('tx-sub')
      );

      if (!result.ok || !result.updatedSubscription || !result.createdTransaction) {
        return false;
      }

      const personalBankId = state.accounts.find((a) => a.workspace === 'personal')?.id;
      const linkedTx: Transaction = {
        ...result.createdTransaction,
        workspace: 'personal',
        accountId: personalBankId,
      };

      setState((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) =>
          s.id === id ? result.updatedSubscription! : s
        ),
        transactions: [linkedTx, ...prev.transactions],
      }));

      markChecklistItem('markPaid');
      pushToast({
        message: t('subscriptionMarkedPaidToast', { name: target.name }),
        tone: 'success',
      });
      return true;
    },
    [state.subscriptions, state.transactions, state.accounts, today, pushToast, t, markChecklistItem]
  );

  // Budgets (updates active workspace budget)
  const updateBudgets = useCallback(
    (budgets: BudgetsConfig) => {
      setState((prev) =>
        prev.workspaceMode === 'personal'
          ? { ...prev, budgets }
          : { ...prev, business: { ...prev.business, budgets } }
      );
      markChecklistItem('carryOver');
      pushToast({ message: t('budgetsSavedToast'), tone: 'success' });
    },
    [pushToast, t, markChecklistItem]
  );

  // Accounts & Transfers
  const saveAccount = useCallback(
    (accInput: Omit<Account, 'id'>, existingId?: string) => {
      setState((prev) => {
        if (existingId) {
          return {
            ...prev,
            accounts: prev.accounts.map((a) =>
              a.id === existingId ? { ...a, ...accInput } : a
            ),
          };
        }
        return {
          ...prev,
          accounts: [...prev.accounts, { ...accInput, id: generateId('acc') }],
        };
      });
      pushToast({ message: 'Account saved.', tone: 'success' });
    },
    [pushToast]
  );

  // Unlink deleted accountId / transferToAccountId references on transactions cleanly
  const deleteAccount = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.filter((a) => a.id !== id),
        transactions: prev.transactions.map((tx) => {
          if (tx.accountId !== id && tx.transferToAccountId !== id) return tx;
          return {
            ...tx,
            accountId: tx.accountId === id ? undefined : tx.accountId,
            transferToAccountId:
              tx.transferToAccountId === id ? undefined : tx.transferToAccountId,
          };
        }),
      }));
      pushToast({ message: 'Account removed and transaction links cleaned.', tone: 'info' });
    },
    [pushToast]
  );

  const reconcileAccount = useCallback(
    (id: string, statementBalancePaise: number) => {
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === id
            ? {
                ...a,
                lastReconciledDate: today,
                reconciledBalancePaise: statementBalancePaise,
              }
            : a
        ),
      }));
      pushToast({ message: 'Statement balance recorded for reconciliation.', tone: 'success' });
    },
    [today, pushToast]
  );

  const recordAccountTransfer = useCallback(
    (params: {
      fromAccountId: string;
      toAccountId: string;
      amountPaise: number;
      date: string;
      note: string;
    }): boolean => {
      const valid = validateTransferInput(params);
      if (!valid.ok) {
        pushToast({ message: valid.reason, tone: 'error' });
        return false;
      }
      const created: Transaction = {
        id: generateId('xfer'),
        date: params.date,
        type: 'transfer',
        category: 'Transfer',
        amountPaise: params.amountPaise,
        note: params.note.trim() || 'Internal account transfer',
        recurring: false,
        workspace: workspaceMode,
        accountId: params.fromAccountId,
        transferToAccountId: params.toAccountId,
      };
      setState((prev) => ({
        ...prev,
        transactions: [created, ...prev.transactions],
      }));
      pushToast({ message: 'Transfer recorded without affecting budgets.', tone: 'success' });
      return true;
    },
    [workspaceMode, pushToast]
  );

  // Savings Goals
  const saveGoal = useCallback(
    (goalInput: Omit<SavingsGoal, 'id' | 'contributions'>, existingId?: string) => {
      setState((prev) => {
        if (existingId) {
          return {
            ...prev,
            savingsGoals: prev.savingsGoals.map((g) =>
              g.id === existingId ? { ...g, ...goalInput } : g
            ),
          };
        }
        const created: SavingsGoal = {
          ...goalInput,
          id: generateId('goal'),
          contributions: [],
        };
        return {
          ...prev,
          savingsGoals: [created, ...prev.savingsGoals],
        };
      });
      pushToast({ message: 'Savings goal saved.', tone: 'success' });
    },
    [pushToast]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.filter((g) => g.id !== id),
      }));
      pushToast({ message: 'Savings goal deleted.', tone: 'info' });
    },
    [pushToast]
  );

  const addGoalContribution = useCallback(
    (goalId: string, amountPaise: number, date: string, note: string) => {
      if (!Number.isInteger(amountPaise) || amountPaise === 0) return;
      setState((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                contributions: [
                  {
                    id: generateId('gc'),
                    date,
                    amountPaise,
                    note: note.trim() || (amountPaise > 0 ? 'Contribution' : 'Withdrawal'),
                  },
                  ...g.contributions,
                ],
              }
            : g
        ),
      }));
      pushToast({
        message:
          amountPaise > 0
            ? 'Contribution added to goal.'
            : 'Withdrawal recorded from goal.',
        tone: 'success',
      });
    },
    [pushToast]
  );

  // Bills
  const saveBill = useCallback(
    (billInput: Omit<Bill, 'id'>, existingId?: string) => {
      setState((prev) => {
        if (existingId) {
          return {
            ...prev,
            bills: prev.bills.map((b) => (b.id === existingId ? { ...b, ...billInput } : b)),
          };
        }
        return {
          ...prev,
          bills: [{ ...billInput, id: generateId('bill') }, ...prev.bills],
        };
      });
      pushToast({ message: 'Bill saved.', tone: 'success' });
    },
    [pushToast]
  );

  const deleteBill = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        bills: prev.bills.filter((b) => b.id !== id),
      }));
      pushToast({ message: 'Bill deleted.', tone: 'info' });
    },
    [pushToast]
  );

  const payBillNow = useCallback(
    (id: string): boolean => {
      const target = state.bills.find((b) => b.id === id);
      if (!target) return false;
      const defaultAcc = state.accounts.find((a) => a.workspace === target.workspace)?.id;
      const res = markBillPaid(target, today, generateId('tx-bill'), defaultAcc);
      if (!res.ok || !res.updatedBill || !res.createdTransaction) return false;

      setState((prev) => ({
        ...prev,
        bills: prev.bills.map((b) => (b.id === id ? res.updatedBill! : b)),
        transactions: [res.createdTransaction!, ...prev.transactions],
      }));
      pushToast({ message: `Paid "${target.name}" and logged expense.`, tone: 'success' });
      return true;
    },
    [state.bills, state.accounts, today, pushToast]
  );

  // Business Workspace Actions
  const setActiveBusinessActor = useCallback((memberId: string) => {
    setState((prev) => ({
      ...prev,
      business: { ...prev.business, activeActorMemberId: memberId },
    }));
  }, []);

  const submitBusinessExpense = useCallback(
    (input: {
      date: string;
      category: ExpenseCategory;
      amountPaise: number;
      vendorName: string;
      department: string;
      note: string;
    }) => {
      const actor =
        state.business.teamMembers.find(
          (m) => m.id === state.business.activeActorMemberId
        ) ?? state.business.teamMembers[0];
      if (!actor) return;

      const reqId = generateId('req');
      const created: BusinessExpenseRequest = {
        id: reqId,
        date: input.date,
        submittedByMemberId: actor.id,
        category: input.category,
        amountPaise: input.amountPaise,
        vendorName: input.vendorName.trim(),
        department: input.department.trim() || actor.department,
        note: input.note.trim(),
        status: 'pending',
      };

      setState((prev) => ({
        ...prev,
        business: {
          ...prev.business,
          expenseRequests: [created, ...prev.business.expenseRequests],
          auditLog: [
            {
              id: generateId('audit'),
              timestampIso: getNowISTIso(today),
              actorName: actor.name,
              actorRole: actor.role,
              workspace: 'business',
              action: 'expense.submitted',
              targetType: 'expense_request',
              targetId: reqId,
              summary: `Submitted ${created.vendorName} expense for ${formatINR(created.amountPaise)}`,
            },
            ...prev.business.auditLog,
          ],
        },
      }));
      pushToast({ message: 'Expense submitted for approval.', tone: 'success' });
    },
    [state.business.teamMembers, state.business.activeActorMemberId, today, pushToast]
  );

  const reviewExpenseRequest = useCallback(
    (requestId: string, decision: 'approved' | 'rejected', comment: string): boolean => {
      const request = state.business.expenseRequests.find((r) => r.id === requestId);
      const reviewer = state.business.teamMembers.find(
        (m) => m.id === state.business.activeActorMemberId
      );
      if (!request || !reviewer) return false;

      const bizAccId = state.accounts.find((a) => a.workspace === 'business')?.id;
      const result = reviewBusinessExpenseRequest({
        request,
        reviewer,
        decision,
        comment,
        today,
        newTransactionId: generateId('tx-biz-exp'),
        newAuditId: generateId('audit'),
        businessAccountId: bizAccId,
      });

      if (!result.ok || !result.updatedRequest || !result.auditEvent) {
        pushToast({
          message: result.error ?? 'Unable to review expense request.',
          tone: 'error',
        });
        return false;
      }

      const auditWithRealTime = {
        ...result.auditEvent,
        timestampIso: getNowISTIso(today),
      };

      setState((prev) => ({
        ...prev,
        transactions: result.createdTransaction
          ? [result.createdTransaction, ...prev.transactions]
          : prev.transactions,
        business: {
          ...prev.business,
          expenseRequests: prev.business.expenseRequests.map((r) =>
            r.id === requestId ? result.updatedRequest! : r
          ),
          auditLog: [auditWithRealTime, ...prev.business.auditLog],
        },
      }));

      markChecklistItem('csvOrRbac');
      pushToast({
        message:
          decision === 'approved'
            ? 'Expense approved and posted to business ledger.'
            : 'Expense rejected and recorded in audit log.',
        tone: decision === 'approved' ? 'success' : 'info',
      });
      return true;
    },
    [
      state.business.expenseRequests,
      state.business.teamMembers,
      state.business.activeActorMemberId,
      state.accounts,
      today,
      pushToast,
      markChecklistItem,
    ]
  );

  const saveInvoice = useCallback(
    (invInput: Omit<Invoice, 'id'>, existingId?: string) => {
      const actor =
        state.business.teamMembers.find(
          (m) => m.id === state.business.activeActorMemberId
        ) ?? state.business.teamMembers[0];

      setState((prev) => {
        const invId = existingId ?? generateId('inv');
        const nextInvoices = existingId
          ? prev.business.invoices.map((i) =>
              i.id === existingId ? { ...i, ...invInput } : i
            )
          : [{ ...invInput, id: invId }, ...prev.business.invoices];

        return {
          ...prev,
          business: {
            ...prev.business,
            invoices: nextInvoices,
            auditLog: actor
              ? [
                  {
                    id: generateId('audit'),
                    timestampIso: getNowISTIso(today),
                    actorName: actor.name,
                    actorRole: actor.role,
                    workspace: 'business',
                    action: existingId ? 'invoice.updated' : 'invoice.created',
                    targetType: 'invoice',
                    targetId: invId,
                    summary: `${existingId ? 'Updated' : 'Created'} ${invInput.direction} invoice ${invInput.invoiceNumber} (${invInput.contactName})`,
                  },
                  ...prev.business.auditLog,
                ]
              : prev.business.auditLog,
          },
        };
      });
      pushToast({ message: 'Invoice saved.', tone: 'success' });
    },
    [state.business.teamMembers, state.business.activeActorMemberId, today, pushToast]
  );

  const deleteInvoice = useCallback(
    (invoiceId: string) => {
      const target = state.business.invoices.find((i) => i.id === invoiceId);
      const actor =
        state.business.teamMembers.find(
          (m) => m.id === state.business.activeActorMemberId
        ) ?? state.business.teamMembers[0];
      if (!target) return;

      setState((prev) => ({
        ...prev,
        business: {
          ...prev.business,
          invoices: prev.business.invoices.filter((i) => i.id !== invoiceId),
          auditLog: actor
            ? [
                {
                  id: generateId('audit'),
                  timestampIso: getNowISTIso(today),
                  actorName: actor.name,
                  actorRole: actor.role,
                  workspace: 'business',
                  action: 'invoice.deleted',
                  targetType: 'invoice',
                  targetId: invoiceId,
                  summary: `Removed invoice ${target.invoiceNumber} (${target.contactName})`,
                },
                ...prev.business.auditLog,
              ]
            : prev.business.auditLog,
        },
      }));
      pushToast({ message: `Invoice ${target.invoiceNumber} removed.`, tone: 'info' });
    },
    [state.business.invoices, state.business.teamMembers, state.business.activeActorMemberId, today, pushToast]
  );

  const settleInvoiceNow = useCallback(
    (invoiceId: string): boolean => {
      const invoice = state.business.invoices.find((i) => i.id === invoiceId);
      const actor = state.business.teamMembers.find(
        (m) => m.id === state.business.activeActorMemberId
      );
      if (!invoice || !actor) return false;

      const bizAccId = state.accounts.find((a) => a.workspace === 'business')?.id;
      const res = markInvoicePaid({
        invoice,
        actor,
        today,
        newTransactionId: generateId('tx-inv'),
        newAuditId: generateId('audit'),
        businessAccountId: bizAccId,
      });

      if (!res.ok || !res.updatedInvoice || !res.createdTransaction || !res.auditEvent) {
        pushToast({ message: res.error ?? 'Unable to settle invoice.', tone: 'error' });
        return false;
      }

      const auditWithRealTime = {
        ...res.auditEvent,
        timestampIso: getNowISTIso(today),
      };

      setState((prev) => ({
        ...prev,
        transactions: [res.createdTransaction!, ...prev.transactions],
        business: {
          ...prev.business,
          invoices: prev.business.invoices.map((i) =>
            i.id === invoiceId ? res.updatedInvoice! : i
          ),
          auditLog: [auditWithRealTime, ...prev.business.auditLog],
        },
      }));
      pushToast({ message: `Invoice ${invoice.invoiceNumber} settled.`, tone: 'success' });
      return true;
    },
    [
      state.business.invoices,
      state.business.teamMembers,
      state.business.activeActorMemberId,
      state.accounts,
      today,
      pushToast,
    ]
  );

  const saveContact = useCallback(
    (contactInput: Omit<ContactRecord, 'id'>, existingId?: string) => {
      setState((prev) => ({
        ...prev,
        business: {
          ...prev.business,
          contacts: existingId
            ? prev.business.contacts.map((c) =>
                c.id === existingId ? { ...c, ...contactInput } : c
              )
            : [{ ...contactInput, id: generateId('contact') }, ...prev.business.contacts],
        },
      }));
      pushToast({ message: 'Contact saved.', tone: 'success' });
    },
    [pushToast]
  );

  const deleteContact = useCallback(
    (contactId: string) => {
      setState((prev) => ({
        ...prev,
        business: {
          ...prev.business,
          contacts: prev.business.contacts.filter((c) => c.id !== contactId),
        },
      }));
      pushToast({ message: 'Contact removed.', tone: 'info' });
    },
    [pushToast]
  );

  const addTeamMember = useCallback(
    (input: { name: string; email: string; role: BusinessRole; department: string }) => {
      const actor =
        state.business.teamMembers.find(
          (m) => m.id === state.business.activeActorMemberId
        ) ?? state.business.teamMembers[0];
      const id = generateId('member');

      setState((prev) => ({
        ...prev,
        business: {
          ...prev.business,
          teamMembers: [
            ...prev.business.teamMembers,
            {
              id,
              name: input.name.trim(),
              email: input.email.trim(),
              role: input.role,
              department: input.department.trim() || 'Operations',
              status: 'active',
            },
          ],
          auditLog: actor
            ? [
                {
                  id: generateId('audit'),
                  timestampIso: getNowISTIso(today),
                  actorName: actor.name,
                  actorRole: actor.role,
                  workspace: 'business',
                  action: 'team.member_added',
                  targetType: 'team',
                  targetId: id,
                  summary: `Added ${input.name.trim()} (${input.role}) to ${input.department.trim() || 'Operations'}`,
                },
                ...prev.business.auditLog,
              ]
            : prev.business.auditLog,
        },
      }));
      pushToast({ message: 'Team member added to workspace.', tone: 'success' });
    },
    [state.business.teamMembers, state.business.activeActorMemberId, today, pushToast]
  );

  const updateTeamMemberRole = useCallback(
    (memberId: string, role: BusinessRole) => {
      const target = state.business.teamMembers.find((m) => m.id === memberId);
      const actor = state.business.teamMembers.find(
        (m) => m.id === state.business.activeActorMemberId
      );
      setState((prev) => ({
        ...prev,
        business: {
          ...prev.business,
          teamMembers: prev.business.teamMembers.map((m) =>
            m.id === memberId ? { ...m, role } : m
          ),
          auditLog:
            actor && target
              ? [
                  {
                    id: generateId('audit'),
                    timestampIso: getNowISTIso(today),
                    actorName: actor.name,
                    actorRole: actor.role,
                    workspace: 'business',
                    action: 'team.role_changed',
                    targetType: 'team',
                    targetId: memberId,
                    summary: `Changed ${target.name}'s role from ${target.role} to ${role}`,
                  },
                  ...prev.business.auditLog,
                ]
              : prev.business.auditLog,
        },
      }));
      pushToast({ message: 'Member role updated.', tone: 'success' });
    },
    [state.business.teamMembers, state.business.activeActorMemberId, today, pushToast]
  );

  const removeTeamMember = useCallback(
    (memberId: string) => {
      if (memberId === state.business.activeActorMemberId) {
        pushToast({ message: 'Switch active actor before removing this member.', tone: 'error' });
        return;
      }
      const target = state.business.teamMembers.find((m) => m.id === memberId);
      const actor = state.business.teamMembers.find(
        (m) => m.id === state.business.activeActorMemberId
      );
      if (!target) return;

      setState((prev) => ({
        ...prev,
        business: {
          ...prev.business,
          teamMembers: prev.business.teamMembers.filter((m) => m.id !== memberId),
          auditLog: actor
            ? [
                {
                  id: generateId('audit'),
                  timestampIso: getNowISTIso(today),
                  actorName: actor.name,
                  actorRole: actor.role,
                  workspace: 'business',
                  action: 'team.member_removed',
                  targetType: 'team',
                  targetId: memberId,
                  summary: `Removed ${target.name} (${target.role}) from workspace`,
                },
                ...prev.business.auditLog,
              ]
            : prev.business.auditLog,
        },
      }));
      pushToast({ message: `${target.name} removed from team.`, tone: 'info' });
    },
    [state.business.activeActorMemberId, state.business.teamMembers, today, pushToast]
  );

  // Entitlements / Onboarding / Preferences
  const setPlanPreview = useCallback(
    (planId: PlanId) => {
      setState((prev) => ({ ...prev, planId }));
      pushToast({ message: `Switched demo entitlements to ${planId.replace('_', ' ')} tier.`, tone: 'info' });
    },
    [pushToast]
  );

  const completeOnboarding = useCallback(
    (opts: {
      name: string;
      email: string;
      workspace: WorkspaceMode;
      language: LanguageCode;
      theme: ThemePreference;
      startMode: 'demo' | 'blank';
    }) => {
      setPersistenceLocked(false);
      setState((prev) => {
        const base =
          opts.startMode === 'blank'
            ? createEmptyState({
                ...prev.preferences,
                language: opts.language,
                theme: opts.theme,
              })
            : prev.transactions.length === 0
              ? createInitialDemoState()
              : prev;

        return {
          ...base,
          workspaceMode: opts.workspace,
          profile: { name: opts.name, email: opts.email, onboarded: true },
          preferences: {
            ...base.preferences,
            language: opts.language,
            theme: opts.theme,
          },
        };
      });
      setActiveScreen(opts.workspace === 'business' ? 'business_overview' : 'overview');
      setAppView('workspace');
      pushToast({ message: `Welcome to PACE, ${opts.name}.`, tone: 'success' });
    },
    [pushToast]
  );

  const setTheme = useCallback((theme: ThemePreference) => {
    setState((prev) => ({ ...prev, preferences: { ...prev.preferences, theme } }));
  }, []);

  const setFontSize = useCallback((fontSize: FontSizePreference) => {
    setState((prev) => ({ ...prev, preferences: { ...prev.preferences, fontSize } }));
  }, []);

  const setLanguage = useCallback((language: LanguageCode) => {
    setState((prev) => ({ ...prev, preferences: { ...prev.preferences, language } }));
  }, []);

  const setTodayOverride = useCallback(
    (dateStr: string | null) => {
      if (dateStr !== null && !isValidDateString(dateStr)) return;
      setState((prev) => ({ ...prev, preferences: { ...prev.preferences, todayOverride: dateStr } }));
      if (dateStr !== null) {
        markChecklistItem('timeTravel');
      }
    },
    [markChecklistItem]
  );

  const resetPreferences = useCallback(() => {
    setState((prev) => ({ ...prev, preferences: { ...DEFAULT_PREFERENCES } }));
    pushToast({ message: t('prefsResetToast'), tone: 'info' });
  }, [pushToast, t]);

  const loadDemoData = useCallback(() => {
    setPersistenceLocked(false);
    setState((prev) => {
      const merged = mergeDemoDataset(
        {
          transactions: prev.transactions,
          subscriptions: prev.subscriptions,
          budgets: prev.budgets,
          accounts: prev.accounts,
          savingsGoals: prev.savingsGoals,
          bills: prev.bills,
          business: prev.business,
        },
        today
      );
      return {
        ...prev,
        transactions: merged.transactions,
        subscriptions: merged.subscriptions,
        budgets: merged.budgets,
        accounts: merged.accounts,
        savingsGoals: merged.savingsGoals,
        bills: merged.bills,
        business: merged.business,
        initializedDemo: true,
      };
    });
    pushToast({ message: t('demoLoadedToast'), tone: 'success' });
  }, [today, pushToast, t]);

  const clearAllData = useCallback(() => {
    setPersistenceLocked(false);
    setState((prev) => createEmptyState(prev.preferences));
    setActiveScreen('overview');
    pushToast({ message: t('dataClearedToast'), tone: 'info' });
  }, [pushToast, t]);

  const restoreBackupState = useCallback(
    (restored: PaceState) => {
      setPersistenceLocked(false);
      setStorageAlert(null);
      setState(restored);
      setActiveScreen(restored.workspaceMode === 'business' ? 'business_overview' : 'overview');
      pushToast({ message: t('backupRestoredToast'), tone: 'success' });
    },
    [pushToast, t]
  );

  const dismissStorageAlert = useCallback(() => {
    setStorageAlert(null);
  }, []);

  const resetCorruptStorageWithDemo = useCallback(() => {
    const fresh = createInitialDemoState();
    setPersistenceLocked(false);
    setStorageAlert(null);
    setState(fresh);
    setActiveScreen('overview');
    repository.save(fresh);
    pushToast({ message: t('demoLoadedToast'), tone: 'success' });
  }, [repository, pushToast, t]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      today,
      isSimulatedDate,
      resolvedTheme,
      appView,
      setAppView,
      enterWorkspace,
      workspaceMode,
      setWorkspaceMode,
      activeScreen,
      setActiveScreen,
      transactionCategoryPreset,
      navigateToTransactionsFiltered,
      clearTransactionCategoryPreset,
      scopedTransactions,
      activeBudgets,
      safeToSpend,
      forecast,
      budgetsSummary,
      analytics,
      healthSummary,
      monthlyBurnPaise,
      yearlyCommitmentPaise,
      upcomingRenewals,
      accountsOverview,
      goalsSummary,
      businessSummary,
      notifications,
      quickAddOpen,
      editingTransaction,
      quickAddPrefill,
      openQuickAdd,
      closeQuickAdd,
      subscriptionModalOpen,
      editingSubscription,
      subscriptionPrefill,
      openSubscriptionModal,
      closeSubscriptionModal,
      csvModalOpen,
      openCsvModal: () => setCsvModalOpen(true),
      closeCsvModal: () => setCsvModalOpen(false),
      searchModalOpen,
      openSearchModal: () => setSearchModalOpen(true),
      closeSearchModal: () => setSearchModalOpen(false),
      affordabilityOpen,
      openAffordability: () => setAffordabilityOpen(true),
      closeAffordability: () => setAffordabilityOpen(false),
      notificationsOpen,
      setNotificationsOpen,
      dismissNotification,
      clearAllNotifications,
      privacyBlur,
      togglePrivacyBlur,
      cautiousMode,
      setCautiousMode,
      tourOpen,
      tourStep,
      tourAutoPlay,
      startTour,
      closeTour,
      setTourStep,
      setTourAutoPlay,
      checklist,
      markChecklistItem,
      applyScenarioPreset,
      saveTransaction,
      deleteTransaction,
      bulkDeleteTransactions,
      bulkUpdateTransactionCategory,
      importTransactions,
      saveSubscription,
      deleteSubscription,
      togglePauseSubscription,
      paySubscriptionNow,
      updateBudgets,
      saveAccount,
      deleteAccount,
      reconcileAccount,
      recordAccountTransfer,
      saveGoal,
      deleteGoal,
      addGoalContribution,
      saveBill,
      deleteBill,
      payBillNow,
      setActiveBusinessActor,
      submitBusinessExpense,
      reviewExpenseRequest,
      saveInvoice,
      deleteInvoice,
      settleInvoiceNow,
      saveContact,
      deleteContact,
      addTeamMember,
      updateTeamMemberRole,
      removeTeamMember,
      setPlanPreview,
      completeOnboarding,
      setTheme,
      setFontSize,
      setLanguage,
      setTodayOverride,
      resetPreferences,
      loadDemoData,
      clearAllData,
      restoreBackupState,
      storageAlert,
      dismissStorageAlert,
      resetCorruptStorageWithDemo,
      toasts,
      pushToast,
      dismissToast,
      t,
    }),
    [
      state,
      today,
      isSimulatedDate,
      resolvedTheme,
      appView,
      enterWorkspace,
      workspaceMode,
      setWorkspaceMode,
      activeScreen,
      transactionCategoryPreset,
      navigateToTransactionsFiltered,
      clearTransactionCategoryPreset,
      scopedTransactions,
      activeBudgets,
      safeToSpend,
      forecast,
      budgetsSummary,
      analytics,
      healthSummary,
      monthlyBurnPaise,
      yearlyCommitmentPaise,
      upcomingRenewals,
      accountsOverview,
      goalsSummary,
      businessSummary,
      notifications,
      quickAddOpen,
      editingTransaction,
      quickAddPrefill,
      openQuickAdd,
      closeQuickAdd,
      subscriptionModalOpen,
      editingSubscription,
      subscriptionPrefill,
      openSubscriptionModal,
      closeSubscriptionModal,
      csvModalOpen,
      searchModalOpen,
      affordabilityOpen,
      notificationsOpen,
      dismissNotification,
      clearAllNotifications,
      privacyBlur,
      togglePrivacyBlur,
      cautiousMode,
      tourOpen,
      tourStep,
      tourAutoPlay,
      startTour,
      closeTour,
      checklist,
      markChecklistItem,
      applyScenarioPreset,
      saveTransaction,
      deleteTransaction,
      bulkDeleteTransactions,
      bulkUpdateTransactionCategory,
      importTransactions,
      saveSubscription,
      deleteSubscription,
      togglePauseSubscription,
      paySubscriptionNow,
      updateBudgets,
      saveAccount,
      deleteAccount,
      reconcileAccount,
      recordAccountTransfer,
      saveGoal,
      deleteGoal,
      addGoalContribution,
      saveBill,
      deleteBill,
      payBillNow,
      setActiveBusinessActor,
      submitBusinessExpense,
      reviewExpenseRequest,
      saveInvoice,
      deleteInvoice,
      settleInvoiceNow,
      saveContact,
      deleteContact,
      addTeamMember,
      updateTeamMemberRole,
      removeTeamMember,
      setPlanPreview,
      completeOnboarding,
      setTheme,
      setFontSize,
      setLanguage,
      setTodayOverride,
      resetPreferences,
      loadDemoData,
      clearAllData,
      restoreBackupState,
      storageAlert,
      dismissStorageAlert,
      resetCorruptStorageWithDemo,
      toasts,
      pushToast,
      dismissToast,
      t,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
