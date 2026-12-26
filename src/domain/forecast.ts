import type { BudgetsConfig, Subscription, Transaction } from './types';
import { daysInMonth, getMonthKey, getStartOfMonth, parseDateParts } from './dates';
import { evaluateBudgetForMonth } from './budgets';
import { getUnpaidRenewalsDueByMonthEndTotal } from './subscriptions';

export interface MonthEndForecast {
  monthKey: string;
  dayOfMonth: number;
  daysInMonth: number;
  nonRecurringToDatePaise: number;
  projectedNonRecurringPaise: number; // A
  recurringInMonthPaise: number; // B
  unpaidRenewalsDuePaise: number; // C
  actualSpentPaise: number;
  projectedTotalPaise: number; // max(actualSpentPaise, A + B + C)
  availableBudgetPaise: number | null;
  deltaAgainstBudgetPaise: number | null; // positive = under budget, negative = over budget
  isEarlyOverspendWarning: boolean;
}

/**
 * Forecast = max(actualSpentInMonth, A + B + C), where:
 *  A = (non-recurring expenses from 1st through today / dayOfMonth) * daysInMonth
 *  B = all recurring expenses dated in this month (up to month end)
 *  C = unpaid active subscription renewals due by month end (including overdue)
 */
export function calculateMonthEndForecast(
  transactions: Transaction[],
  subscriptions: Subscription[],
  budgets: BudgetsConfig,
  today: string
): MonthEndForecast {
  const parts = parseDateParts(today);
  const monthKey = getMonthKey(today);
  const totalDays = parts ? daysInMonth(parts.year, parts.month) : 30;
  const dayOfMonth = parts ? parts.day : 1;
  const monthStart = getStartOfMonth(monthKey);

  let nonRecurringToDatePaise = 0;
  let nonRecurringInMonthPaise = 0;
  let recurringInMonthPaise = 0;
  let actualSpentPaise = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (getMonthKey(tx.date) !== monthKey) continue;

    if (tx.date <= today) {
      actualSpentPaise += tx.amountPaise;
    }

    if (tx.recurring) {
      if (tx.date <= today) {
        recurringInMonthPaise += tx.amountPaise;
      }
    } else {
      nonRecurringInMonthPaise += tx.amountPaise;
      if (tx.date >= monthStart && tx.date <= today) {
        nonRecurringToDatePaise += tx.amountPaise;
      }
    }
  }

  const rawProjectedNonRecurringPaise = Math.round(
    (nonRecurringToDatePaise / dayOfMonth) * totalDays
  );
  // Ensure projected non-recurring never undercuts actual non-recurring already recorded in this month
  const projectedNonRecurringPaise = Math.max(
    rawProjectedNonRecurringPaise,
    nonRecurringToDatePaise
  );

  const unpaidRenewalsDuePaise = getUnpaidRenewalsDueByMonthEndTotal(
    subscriptions,
    today,
    transactions
  );

  const projectedTotalPaise = Math.max(
    actualSpentPaise,
    projectedNonRecurringPaise + recurringInMonthPaise + unpaidRenewalsDuePaise,
    nonRecurringInMonthPaise > nonRecurringToDatePaise
      ? actualSpentPaise
      : projectedNonRecurringPaise + recurringInMonthPaise + unpaidRenewalsDuePaise
  );

  const overallBudget = evaluateBudgetForMonth(
    transactions,
    budgets.overallMonthlyPaise,
    monthKey,
    undefined,
    today
  );
  const availableBudgetPaise = overallBudget.availableBudgetPaise;
  const deltaAgainstBudgetPaise =
    availableBudgetPaise !== null ? availableBudgetPaise - projectedTotalPaise : null;
  const isEarlyOverspendWarning =
    availableBudgetPaise !== null && projectedTotalPaise > availableBudgetPaise;

  return {
    monthKey,
    dayOfMonth,
    daysInMonth: totalDays,
    nonRecurringToDatePaise,
    projectedNonRecurringPaise,
    recurringInMonthPaise,
    unpaidRenewalsDuePaise,
    actualSpentPaise,
    projectedTotalPaise,
    availableBudgetPaise,
    deltaAgainstBudgetPaise,
    isEarlyOverspendWarning,
  };
}
