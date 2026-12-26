import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  type BudgetsConfig,
  type FontSizePreference,
  type LanguageCode,
  type NavScreen,
  type PaceState,
  type Subscription,
  type ThemePreference,
  type Transaction,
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
import { mergeDemoDataset } from '../domain/demo';
import {
  createEmptyState,
  createInitialDemoState,
  DEFAULT_PREFERENCES,
  loadStateFromStorage,
  saveStateToStorage,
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

interface AppContextValue {
  state: PaceState;
  today: string;
  isSimulatedDate: boolean;
  resolvedTheme: 'dark' | 'light';
  activeScreen: NavScreen;
  setActiveScreen: (screen: NavScreen) => void;

  // Derived domain models
  safeToSpend: SafeToSpendSummary;
  forecast: MonthEndForecast;
  budgetsSummary: AllBudgetsSummary;
  analytics: AnalyticsSummary;
  monthlyBurnPaise: number;
  yearlyCommitmentPaise: number;
  upcomingRenewals: Array<{ subscription: Subscription; info: SubscriptionRenewalInfo }>;

  // Modals
  quickAddOpen: boolean;
  editingTransaction: Transaction | null;
  openQuickAdd: (tx?: Transaction | null) => void;
  closeQuickAdd: () => void;

  subscriptionModalOpen: boolean;
  editingSubscription: Subscription | null;
  openSubscriptionModal: (sub?: Subscription | null) => void;
  closeSubscriptionModal: () => void;

  csvModalOpen: boolean;
  openCsvModal: () => void;
  closeCsvModal: () => void;

  // Actions
  saveTransaction: (txInput: Omit<Transaction, 'id'>, existingId?: string) => void;
  deleteTransaction: (id: string) => void;
  importTransactions: (newTxs: Transaction[]) => void;

  saveSubscription: (subInput: Omit<Subscription, 'id' | 'paidRenewalDates' | 'billingDay'>, existingId?: string) => void;
  deleteSubscription: (id: string) => void;
  togglePauseSubscription: (id: string) => void;
  paySubscriptionNow: (id: string) => boolean;

  updateBudgets: (budgets: BudgetsConfig) => void;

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

  // i18n helper
  t: (key: keyof TranslationDictionary, vars?: Record<string, string | number>) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialLoad = useMemo(() => loadStateFromStorage(), []);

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

  // Never overwrite corrupt storage silently; hold an empty in-memory session until user chooses to recover or reset
  const [persistenceLocked, setPersistenceLocked] = useState<boolean>(
    () => initialLoad.status === 'error' && initialLoad.errorKind === 'corrupt'
  );

  const [state, setState] = useState<PaceState>(() => {
    if (initialLoad.status === 'ok' && initialLoad.state) {
      return initialLoad.state;
    }
    if (initialLoad.status === 'empty') {
      const demoState = createInitialDemoState();
      saveStateToStorage(demoState);
      return demoState;
    }
    if (initialLoad.status === 'error' && initialLoad.errorKind === 'corrupt') {
      return createEmptyState(DEFAULT_PREFERENCES);
    }
    // Blocked storage: run in-memory demo so app is immediately usable
    return createInitialDemoState();
  });

  const [activeScreen, setActiveScreen] = useState<NavScreen>('overview');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [subscriptionModalOpen, setSubscriptionModalOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemPrefersDark());

  const toastTimersRef = useRef<Map<string, number>>(new Map());

  const lang = state.preferences.language;

  const t = useCallback(
    (key: keyof TranslationDictionary, vars?: Record<string, string | number>) =>
      translate(lang, key, vars),
    [lang]
  );

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      // Clear any previous toast timers so toasts never stack over mobile content
      for (const timer of toastTimersRef.current.values()) {
        window.clearTimeout(timer);
      }
      toastTimersRef.current.clear();

      const id = generateId('toast');
      setToasts([{ ...toast, id }]);
      const duration = toast.onAction ? 6500 : 3500;
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, duration);
      toastTimersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  // Persist changes whenever state updates (unless locked due to corrupt storage protection)
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (persistenceLocked) return;
    const res = saveStateToStorage(state);
    if (!res.ok && res.errorKind) {
      setStorageAlert({
        kind: res.errorKind,
        message: res.errorMessage ?? 'Could not save to browser storage.',
      });
    }
  }, [state, persistenceLocked]);

  // Listen to OS theme preference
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

  // Apply theme, font size, and language attributes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-font-size', state.preferences.fontSize);
    root.setAttribute('lang', state.preferences.language);
  }, [resolvedTheme, state.preferences.fontSize, state.preferences.language]);

  // Global keyboard shortcut: press N for Quick Add, ignored while typing in any field
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== 'n' && e.key !== 'N') return;

      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }
      if (quickAddOpen || subscriptionModalOpen || csvModalOpen) return;

      e.preventDefault();
      setEditingTransaction(null);
      setQuickAddOpen(true);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickAddOpen, subscriptionModalOpen, csvModalOpen]);

  // Central "today" value (Asia/Kolkata by default, overridable in Settings)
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

  // Derived pure financial computations
  const safeToSpend = useMemo(
    () =>
      calculateSafeToSpend(
        state.transactions,
        state.subscriptions,
        state.budgets,
        today
      ),
    [state.transactions, state.subscriptions, state.budgets, today]
  );

  const forecast = useMemo(
    () =>
      calculateMonthEndForecast(
        state.transactions,
        state.subscriptions,
        state.budgets,
        today
      ),
    [state.transactions, state.subscriptions, state.budgets, today]
  );

  const budgetsSummary = useMemo(
    () => evaluateAllBudgets(state.transactions, state.budgets, currentMonthKey),
    [state.transactions, state.budgets, currentMonthKey]
  );

  const analytics = useMemo(
    () => calculateAnalytics(state.transactions, today, 6),
    [state.transactions, today]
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
    () => getUpcomingOrOverdueRenewals(state.subscriptions, today, state.transactions),
    [state.subscriptions, today, state.transactions]
  );

  // Modal controls
  const openQuickAdd = useCallback((tx: Transaction | null = null) => {
    setEditingTransaction(tx);
    setQuickAddOpen(true);
  }, []);

  const closeQuickAdd = useCallback(() => {
    setQuickAddOpen(false);
    setEditingTransaction(null);
  }, []);

  const openSubscriptionModal = useCallback((sub: Subscription | null = null) => {
    setEditingSubscription(sub);
    setSubscriptionModalOpen(true);
  }, []);

  const closeSubscriptionModal = useCallback(() => {
    setSubscriptionModalOpen(false);
    setEditingSubscription(null);
  }, []);

  // Transaction CRUD + Undo
  const saveTransaction = useCallback(
    (txInput: Omit<Transaction, 'id'>, existingId?: string) => {
      setState((prev) => {
        if (existingId) {
          return {
            ...prev,
            transactions: prev.transactions.map((item) =>
              item.id === existingId ? { ...item, ...txInput } : item
            ),
          };
        }
        const created: Transaction = {
          ...txInput,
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

      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((item) => item.id !== id),
        subscriptions: revertSubscriptionOnExpenseDelete(prev.subscriptions, target),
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
            };
          });
          pushToast({ message: t('transactionRestoredToast'), tone: 'success' });
        },
      });
    },
    [state.transactions, pushToast, t]
  );

  const importTransactions = useCallback((newTxs: Transaction[]) => {
    if (newTxs.length === 0) return;
    setState((prev) => ({
      ...prev,
      transactions: [...newTxs, ...prev.transactions],
    }));
  }, []);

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

      const result = markSubscriptionPaid(
        target,
        today,
        state.transactions,
        generateId('tx-sub')
      );

      if (!result.ok || !result.updatedSubscription || !result.createdTransaction) {
        return false;
      }

      setState((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) =>
          s.id === id ? result.updatedSubscription! : s
        ),
        transactions: [result.createdTransaction!, ...prev.transactions],
      }));

      pushToast({
        message: t('subscriptionMarkedPaidToast', { name: target.name }),
        tone: 'success',
      });
      return true;
    },
    [state.subscriptions, state.transactions, today, pushToast, t]
  );

  // Budgets
  const updateBudgets = useCallback(
    (budgets: BudgetsConfig) => {
      setState((prev) => ({ ...prev, budgets }));
      pushToast({ message: t('budgetsSavedToast'), tone: 'success' });
    },
    [pushToast, t]
  );

  // Preferences
  const setTheme = useCallback((theme: ThemePreference) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, theme },
    }));
  }, []);

  const setFontSize = useCallback((fontSize: FontSizePreference) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, fontSize },
    }));
  }, []);

  const setLanguage = useCallback((language: LanguageCode) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, language },
    }));
  }, []);

  const setTodayOverride = useCallback((dateStr: string | null) => {
    if (dateStr !== null && !isValidDateString(dateStr)) return;
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, todayOverride: dateStr },
    }));
  }, []);

  const resetPreferences = useCallback(() => {
    setState((prev) => ({
      ...prev,
      preferences: { ...DEFAULT_PREFERENCES },
    }));
    pushToast({ message: t('prefsResetToast'), tone: 'info' });
  }, [pushToast, t]);

  // Demo & Data management
  const loadDemoData = useCallback(() => {
    setPersistenceLocked(false);
    setState((prev) => {
      const merged = mergeDemoDataset(
        {
          transactions: prev.transactions,
          subscriptions: prev.subscriptions,
          budgets: prev.budgets,
        },
        today
      );
      return {
        ...prev,
        transactions: merged.transactions,
        subscriptions: merged.subscriptions,
        budgets: merged.budgets,
        initializedDemo: true,
      };
    });
    pushToast({ message: t('demoLoadedToast'), tone: 'success' });
  }, [today, pushToast, t]);

  const clearAllData = useCallback(() => {
    setPersistenceLocked(false);
    setState((prev) => createEmptyState(prev.preferences));
    pushToast({ message: t('dataClearedToast'), tone: 'info' });
  }, [pushToast, t]);

  const restoreBackupState = useCallback(
    (restored: PaceState) => {
      setPersistenceLocked(false);
      setStorageAlert(null);
      setState(restored);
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
    saveStateToStorage(fresh);
    pushToast({ message: t('demoLoadedToast'), tone: 'success' });
  }, [pushToast, t]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      today,
      isSimulatedDate,
      resolvedTheme,
      activeScreen,
      setActiveScreen,
      safeToSpend,
      forecast,
      budgetsSummary,
      analytics,
      monthlyBurnPaise,
      yearlyCommitmentPaise,
      upcomingRenewals,
      quickAddOpen,
      editingTransaction,
      openQuickAdd,
      closeQuickAdd,
      subscriptionModalOpen,
      editingSubscription,
      openSubscriptionModal,
      closeSubscriptionModal,
      csvModalOpen,
      openCsvModal: () => setCsvModalOpen(true),
      closeCsvModal: () => setCsvModalOpen(false),
      saveTransaction,
      deleteTransaction,
      importTransactions,
      saveSubscription,
      deleteSubscription,
      togglePauseSubscription,
      paySubscriptionNow,
      updateBudgets,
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
      activeScreen,
      safeToSpend,
      forecast,
      budgetsSummary,
      analytics,
      monthlyBurnPaise,
      yearlyCommitmentPaise,
      upcomingRenewals,
      quickAddOpen,
      editingTransaction,
      openQuickAdd,
      closeQuickAdd,
      subscriptionModalOpen,
      editingSubscription,
      openSubscriptionModal,
      closeSubscriptionModal,
      csvModalOpen,
      saveTransaction,
      deleteTransaction,
      importTransactions,
      saveSubscription,
      deleteSubscription,
      togglePauseSubscription,
      paySubscriptionNow,
      updateBudgets,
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
