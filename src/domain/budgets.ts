import {
  EXPENSE_CATEGORIES,
  type BudgetsConfig,
  type ExpenseCategory,
  type Subscription,
  type Transaction,
} from './types';
import {
  daysInMonth,
  getMonthKey,
  listMonthsInclusive,
  parseDateParts,
} from './dates';
import { getUnpaidRenewalsDueByMonthEndTotal } from './subscriptions';

export type BudgetStatus = 'none' | 'ok' | 'warning' | 'exceeded';

export interface MonthlyBudgetLedgerEntry {
  monthKey: string;
  monthlyBudgetPaise: number;
  openingCarryOverPaise: number;
  availableBudgetPaise: number;
  spentPaise: number;
  closingCarryOverPaise: number;
  percentUsed: number; // 0..N
  status: BudgetStatus;
}

export interface BudgetEvaluation {
  monthlyBudgetPaise: number | null;
  openingCarryOverPaise: number;
  availableBudgetPaise: number | null;
  spentPaise: number;
  remainingPaise: number | null;
  closingCarryOverPaise: number | null;
  percentUsed: number | null;
  status: BudgetStatus;
  history: MonthlyBudgetLedgerEntry[];
}

export interface AllBudgetsSummary {
  monthKey: string;
  overall: BudgetEvaluation;
  categories: Record<ExpenseCategory, BudgetEvaluation>;
  alerts: Array<{
    scope: 'overall' | ExpenseCategory;
    status: 'warning' | 'exceeded';
    evaluation: BudgetEvaluation;
  }>;
}

export interface SafeToSpendSummary {
  hasBudget: boolean;
  daysLeftIncludingToday: number;
  availableBudgetPaise: number | null;
  spentThisMonthPaise: number;
  remainingPaise: number | null;
  dailyPaise: number | null;
  unpaidRenewalsDuePaise: number;
  cautiousRemainingPaise: number | null;
  cautiousDailyPaise: number | null;
}

export function getBudgetStatus(
  monthlyBudgetPaise: number | null,
  availableBudgetPaise: number,
  spentPaise: number
): { status: BudgetStatus; percentUsed: number } {
  if (monthlyBudgetPaise === null || monthlyBudgetPaise <= 0) {
    return { status: 'none', percentUsed: 0 };
  }
  if (availableBudgetPaise <= 0) {
    return { status: 'exceeded', percentUsed: 100 };
  }
  const percentUsed = (spentPaise / availableBudgetPaise) * 100;
  // Exact integer arithmetic for 100% and 80% thresholds
  if (spentPaise >= availableBudgetPaise) {
    return { status: 'exceeded', percentUsed };
  }
  if (spentPaise * 100 >= availableBudgetPaise * 80) {
    return { status: 'warning', percentUsed };
  }
  return { status: 'ok', percentUsed };
}

export function getFirstMonthWithData(transactions: Transaction[], fallbackMonthKey: string): string {
  if (transactions.length === 0) return fallbackMonthKey;
  let earliest = getMonthKey(transactions[0].date);
  for (let i = 1; i < transactions.length; i += 1) {
    const mk = getMonthKey(transactions[i].date);
    if (mk < earliest) earliest = mk;
  }
  return earliest;
}

/**
 * Dynamically derives monthly carry-over ledger from the first month with data
 * through targetMonthKey (including empty months). Never stored, always derived.
 * When `asOfDate` is supplied and `targetMonthKey === getMonthKey(asOfDate)`,
 * only transactions on or before `asOfDate` are counted for that month.
 */
export function evaluateBudgetForMonth(
  transactions: Transaction[],
  monthlyBudgetPaise: number | null,
  targetMonthKey: string,
  category?: ExpenseCategory,
  asOfDate?: string
): BudgetEvaluation {
  const asOfMonthKey = asOfDate ? getMonthKey(asOfDate) : null;
  const shouldCutoffTargetMonth = Boolean(asOfDate && asOfMonthKey === targetMonthKey);

  const spentInTargetMonth = transactions.reduce((sum, tx) => {
    if (tx.type !== 'expense') return sum;
    if (category && tx.category !== category) return sum;
    if (getMonthKey(tx.date) !== targetMonthKey) return sum;
    if (shouldCutoffTargetMonth && asOfDate && tx.date > asOfDate) return sum;
    return sum + tx.amountPaise;
  }, 0);

  if (monthlyBudgetPaise === null || monthlyBudgetPaise <= 0) {
    return {
      monthlyBudgetPaise: null,
      openingCarryOverPaise: 0,
      availableBudgetPaise: null,
      spentPaise: spentInTargetMonth,
      remainingPaise: null,
      closingCarryOverPaise: null,
      percentUsed: null,
      status: 'none',
      history: [],
    };
  }

  const eligibleForRange = asOfDate
    ? transactions.filter((tx) => tx.date <= asOfDate || getMonthKey(tx.date) !== asOfMonthKey)
    : transactions;

  const firstMonth = getFirstMonthWithData(eligibleForRange, targetMonthKey);
  const startMonth = firstMonth <= targetMonthKey ? firstMonth : targetMonthKey;
  const months = listMonthsInclusive(startMonth, targetMonthKey);

  // Pre-aggregate expenses per month
  const spentByMonth = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (category && tx.category !== category) continue;
    const mk = getMonthKey(tx.date);
    if (asOfDate && mk === asOfMonthKey && tx.date > asOfDate) continue;
    spentByMonth.set(mk, (spentByMonth.get(mk) ?? 0) + tx.amountPaise);
  }

  const history: MonthlyBudgetLedgerEntry[] = [];
  let prevClosingCarryOver = 0;

  for (const mk of months) {
    const openingCarryOverPaise = prevClosingCarryOver;
    const availableBudgetPaise = monthlyBudgetPaise + openingCarryOverPaise;
    const spentPaise = spentByMonth.get(mk) ?? 0;
    const closingCarryOverPaise = openingCarryOverPaise + monthlyBudgetPaise - spentPaise;
    const { status, percentUsed } = getBudgetStatus(
      monthlyBudgetPaise,
      availableBudgetPaise,
      spentPaise
    );

    history.push({
      monthKey: mk,
      monthlyBudgetPaise,
      openingCarryOverPaise,
      availableBudgetPaise,
      spentPaise,
      closingCarryOverPaise,
      percentUsed,
      status,
    });

    prevClosingCarryOver = closingCarryOverPaise;
  }

  const latest = history[history.length - 1];
  return {
    monthlyBudgetPaise,
    openingCarryOverPaise: latest.openingCarryOverPaise,
    availableBudgetPaise: latest.availableBudgetPaise,
    spentPaise: latest.spentPaise,
    remainingPaise: latest.availableBudgetPaise - latest.spentPaise,
    closingCarryOverPaise: latest.closingCarryOverPaise,
    percentUsed: latest.percentUsed,
    status: latest.status,
    history,
  };
}

export function evaluateAllBudgets(
  transactions: Transaction[],
  budgets: BudgetsConfig,
  targetMonthKey: string,
  asOfDate?: string
): AllBudgetsSummary {
  const overall = evaluateBudgetForMonth(
    transactions,
    budgets.overallMonthlyPaise,
    targetMonthKey,
    undefined,
    asOfDate
  );

  const categories = {} as Record<ExpenseCategory, BudgetEvaluation>;
  const alerts: AllBudgetsSummary['alerts'] = [];

  if (overall.status === 'warning' || overall.status === 'exceeded') {
    alerts.push({ scope: 'overall', status: overall.status, evaluation: overall });
  }

  for (const cat of EXPENSE_CATEGORIES) {
    const budgetVal = budgets.categories[cat] ?? null;
    const evaluation = evaluateBudgetForMonth(
      transactions,
      budgetVal,
      targetMonthKey,
      cat,
      asOfDate
    );
    categories[cat] = evaluation;
    if (evaluation.status === 'warning' || evaluation.status === 'exceeded') {
      alerts.push({ scope: cat, status: evaluation.status, evaluation });
    }
  }

  // Sort exceeded alerts before warnings
  alerts.sort((a, b) => {
    if (a.status === b.status) return 0;
    return a.status === 'exceeded' ? -1 : 1;
  });

  return {
    monthKey: targetMonthKey,
    overall,
    categories,
    alerts,
  };
}

export function calculateSafeToSpend(
  transactions: Transaction[],
  subscriptions: Subscription[],
  budgets: BudgetsConfig,
  today: string,
  asOfDate: string = today
): SafeToSpendSummary {
  const parts = parseDateParts(today);
  const monthKey = getMonthKey(today);
  const totalDays = parts ? daysInMonth(parts.year, parts.month) : 30;
  const dayOfMonth = parts ? parts.day : 1;
  const daysLeftIncludingToday = Math.max(1, totalDays - dayOfMonth + 1);

  const overall = evaluateBudgetForMonth(
    transactions,
    budgets.overallMonthlyPaise,
    monthKey,
    undefined,
    asOfDate
  );
  const unpaidRenewalsDuePaise = getUnpaidRenewalsDueByMonthEndTotal(
    subscriptions,
    today,
    transactions
  );

  if (overall.availableBudgetPaise === null) {
    return {
      hasBudget: false,
      daysLeftIncludingToday,
      availableBudgetPaise: null,
      spentThisMonthPaise: overall.spentPaise,
      remainingPaise: null,
      dailyPaise: null,
      unpaidRenewalsDuePaise,
      cautiousRemainingPaise: null,
      cautiousDailyPaise: null,
    };
  }

  const remainingPaise = overall.availableBudgetPaise - overall.spentPaise;
  const dailyPaise = Math.round(Math.max(0, remainingPaise) / daysLeftIncludingToday);
  const cautiousRemainingPaise = remainingPaise - unpaidRenewalsDuePaise;
  const cautiousDailyPaise = Math.round(
    Math.max(0, cautiousRemainingPaise) / daysLeftIncludingToday
  );

  return {
    hasBudget: true,
    daysLeftIncludingToday,
    availableBudgetPaise: overall.availableBudgetPaise,
    spentThisMonthPaise: overall.spentPaise,
    remainingPaise,
    dailyPaise,
    unpaidRenewalsDuePaise,
    cautiousRemainingPaise,
    cautiousDailyPaise,
  };
}
