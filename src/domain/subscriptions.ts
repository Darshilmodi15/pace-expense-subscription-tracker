import type { Subscription, Transaction } from './types';
import {
  addMonthsPreservingDay,
  addYearsPreservingDay,
  diffDays,
  getEndOfMonth,
  parseDateParts,
} from './dates';

export type RenewalUrgency = 'overdue' | 'due-soon' | 'upcoming' | 'paused';

export interface SubscriptionRenewalInfo {
  urgency: RenewalUrgency;
  daysUntil: number | null; // negative = overdue, 0 = today, 1..7 = due soon
  isEligibleToMarkPaid: boolean;
  isDueByMonthEnd: boolean;
  monthlyEquivalentPaise: number;
}

export function getMonthlyEquivalentPaise(sub: Subscription): number {
  return sub.cycle === 'monthly' ? sub.amountPaise : Math.round(sub.amountPaise / 12);
}

/**
 * Monthly burn: active monthly amounts plus active yearly amounts divided by 12,
 * rounded to the nearest paisa.
 */
export function calculateMonthlyBurn(subscriptions: Subscription[]): number {
  let monthlySum = 0;
  let yearlySum = 0;
  for (const sub of subscriptions) {
    if (sub.status !== 'active') continue;
    if (sub.cycle === 'monthly') {
      monthlySum += sub.amountPaise;
    } else {
      yearlySum += sub.amountPaise;
    }
  }
  return monthlySum + Math.round(yearlySum / 12);
}

export function calculateYearlyCommitment(subscriptions: Subscription[]): number {
  let total = 0;
  for (const sub of subscriptions) {
    if (sub.status !== 'active') continue;
    total += sub.cycle === 'monthly' ? sub.amountPaise * 12 : sub.amountPaise;
  }
  return total;
}

export function advanceRenewalDate(sub: Pick<Subscription, 'nextRenewalDate' | 'cycle' | 'billingDay'>): string {
  const billingDay = sub.billingDay || parseDateParts(sub.nextRenewalDate)?.day || 1;
  if (sub.cycle === 'monthly') {
    return addMonthsPreservingDay(sub.nextRenewalDate, 1, billingDay);
  }
  return addYearsPreservingDay(sub.nextRenewalDate, 1, billingDay);
}

export function getSubscriptionRenewalInfo(
  sub: Subscription,
  today: string,
  transactions: Transaction[] = []
): SubscriptionRenewalInfo {
  const monthlyEquivalentPaise = getMonthlyEquivalentPaise(sub);

  if (sub.status === 'paused') {
    return {
      urgency: 'paused',
      daysUntil: null,
      isEligibleToMarkPaid: false,
      isDueByMonthEnd: false,
      monthlyEquivalentPaise,
    };
  }

  const daysUntil = diffDays(today, sub.nextRenewalDate);
  const alreadyPaidThisDate =
    sub.paidRenewalDates.includes(sub.nextRenewalDate) ||
    transactions.some(
      (tx) =>
        tx.linkedSubscriptionId === sub.id && tx.linkedRenewalDate === sub.nextRenewalDate
    );

  let urgency: RenewalUrgency;
  if (daysUntil < 0) {
    urgency = 'overdue';
  } else if (daysUntil <= 7) {
    urgency = 'due-soon';
  } else {
    urgency = 'upcoming';
  }

  const monthEnd = getEndOfMonth(today);
  const isDueByMonthEnd = !alreadyPaidThisDate && sub.nextRenewalDate <= monthEnd;
  const isEligibleToMarkPaid = !alreadyPaidThisDate && daysUntil <= 7;

  return {
    urgency,
    daysUntil,
    isEligibleToMarkPaid,
    isDueByMonthEnd,
    monthlyEquivalentPaise,
  };
}

export function getUnpaidRenewalsDueByMonthEnd(
  subscriptions: Subscription[],
  today: string,
  transactions: Transaction[] = []
): Subscription[] {
  return subscriptions.filter(
    (sub) => getSubscriptionRenewalInfo(sub, today, transactions).isDueByMonthEnd
  );
}

export function getUnpaidRenewalsDueByMonthEndTotal(
  subscriptions: Subscription[],
  today: string,
  transactions: Transaction[] = []
): number {
  return getUnpaidRenewalsDueByMonthEnd(subscriptions, today, transactions).reduce(
    (acc, sub) => acc + sub.amountPaise,
    0
  );
}

export function getUpcomingOrOverdueRenewals(
  subscriptions: Subscription[],
  today: string,
  transactions: Transaction[] = []
): Array<{ subscription: Subscription; info: SubscriptionRenewalInfo }> {
  return subscriptions
    .map((subscription) => ({
      subscription,
      info: getSubscriptionRenewalInfo(subscription, today, transactions),
    }))
    .filter(({ info }) => info.urgency === 'overdue' || info.urgency === 'due-soon')
    .sort((a, b) => (a.info.daysUntil ?? 999) - (b.info.daysUntil ?? 999));
}

export interface MarkPaidResult {
  ok: boolean;
  error?: 'not-eligible' | 'already-paid' | 'paused';
  updatedSubscription?: Subscription;
  createdTransaction?: Transaction;
}

export function markSubscriptionPaid(
  sub: Subscription,
  today: string,
  existingTransactions: Transaction[],
  transactionId: string
): MarkPaidResult {
  if (sub.status === 'paused') {
    return { ok: false, error: 'paused' };
  }

  const alreadyPaid =
    sub.paidRenewalDates.includes(sub.nextRenewalDate) ||
    existingTransactions.some(
      (tx) =>
        tx.linkedSubscriptionId === sub.id && tx.linkedRenewalDate === sub.nextRenewalDate
    );

  if (alreadyPaid) {
    return { ok: false, error: 'already-paid' };
  }

  const daysUntil = diffDays(today, sub.nextRenewalDate);
  if (daysUntil > 7) {
    return { ok: false, error: 'not-eligible' };
  }

  const renewalDatePaid = sub.nextRenewalDate;
  const nextRenewalDate = advanceRenewalDate(sub);

  const createdTransaction: Transaction = {
    id: transactionId,
    date: today,
    type: 'expense',
    category: sub.category,
    amountPaise: sub.amountPaise,
    note: `${sub.name} (${sub.cycle === 'monthly' ? 'Monthly' : 'Yearly'} renewal)`,
    recurring: true,
    linkedSubscriptionId: sub.id,
    linkedRenewalDate: renewalDatePaid,
  };

  const updatedSubscription: Subscription = {
    ...sub,
    nextRenewalDate,
    paidRenewalDates: [...sub.paidRenewalDates, renewalDatePaid],
  };

  return {
    ok: true,
    updatedSubscription,
    createdTransaction,
  };
}

/**
 * When a transaction linked to a subscription renewal is deleted, make that renewal unpaid again.
 */
export function revertSubscriptionOnExpenseDelete(
  subscriptions: Subscription[],
  deletedTx: Transaction
): Subscription[] {
  if (!deletedTx.linkedSubscriptionId || !deletedTx.linkedRenewalDate) {
    return subscriptions;
  }

  return subscriptions.map((sub) => {
    if (sub.id !== deletedTx.linkedSubscriptionId) return sub;
    const paidDate = deletedTx.linkedRenewalDate!;
    const filteredPaid = sub.paidRenewalDates.filter((d) => d !== paidDate);
    // Restore nextRenewalDate back to the unpaid renewal date if it was advanced past it
    const restoredNext =
      paidDate < sub.nextRenewalDate ? paidDate : sub.nextRenewalDate;
    return {
      ...sub,
      nextRenewalDate: restoredNext,
      paidRenewalDates: filteredPaid,
    };
  });
}

/**
 * If a deleted linked transaction is restored via Undo, re-apply its paid state cleanly.
 */
export function reapplySubscriptionOnExpenseRestore(
  subscriptions: Subscription[],
  restoredTx: Transaction
): Subscription[] {
  if (!restoredTx.linkedSubscriptionId || !restoredTx.linkedRenewalDate) {
    return subscriptions;
  }

  return subscriptions.map((sub) => {
    if (sub.id !== restoredTx.linkedSubscriptionId) return sub;
    const paidDate = restoredTx.linkedRenewalDate!;
    const paidSet = new Set(sub.paidRenewalDates);
    paidSet.add(paidDate);
    const nextRenewalDate =
      sub.nextRenewalDate === paidDate ? advanceRenewalDate(sub) : sub.nextRenewalDate;
    return {
      ...sub,
      nextRenewalDate,
      paidRenewalDates: Array.from(paidSet),
    };
  });
}
