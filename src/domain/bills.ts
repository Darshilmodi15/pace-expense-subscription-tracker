import type { Bill, Transaction } from './types';
import { addMonthsPreservingDay, diffDays, parseDateParts } from './dates';

export type BillUrgency = 'overdue' | 'due-soon' | 'upcoming' | 'paid';

export interface BillEvaluation {
  bill: Bill;
  daysUntilDue: number;
  urgency: BillUrgency;
}

export function evaluateBill(bill: Bill, today: string): BillEvaluation {
  const daysUntilDue = diffDays(today, bill.dueDate);
  if (bill.status === 'paid') {
    return { bill, daysUntilDue, urgency: 'paid' };
  }
  if (daysUntilDue < 0) {
    return { bill, daysUntilDue, urgency: 'overdue' };
  }
  if (daysUntilDue <= 7) {
    return { bill, daysUntilDue, urgency: 'due-soon' };
  }
  return { bill, daysUntilDue, urgency: 'upcoming' };
}

export function advanceBillDate(bill: Bill): string {
  const day = parseDateParts(bill.dueDate)?.day ?? 1;
  if (bill.recurrence === 'monthly') {
    return addMonthsPreservingDay(bill.dueDate, 1, day);
  }
  if (bill.recurrence === 'quarterly') {
    return addMonthsPreservingDay(bill.dueDate, 3, day);
  }
  if (bill.recurrence === 'yearly') {
    return addMonthsPreservingDay(bill.dueDate, 12, day);
  }
  return bill.dueDate;
}

export interface PayBillResult {
  ok: boolean;
  updatedBill?: Bill;
  createdTransaction?: Transaction;
}

export function markBillPaid(
  bill: Bill,
  today: string,
  newTransactionId: string,
  accountId?: string
): PayBillResult {
  if (bill.status === 'paid' && bill.recurrence === 'none') {
    return { ok: false };
  }

  const createdTransaction: Transaction = {
    id: newTransactionId,
    date: today,
    type: 'expense',
    category: bill.category,
    amountPaise: bill.amountPaise,
    note: `${bill.name} (Bill paid)`,
    recurring: bill.recurrence !== 'none',
    workspace: bill.workspace,
    accountId,
    linkedBillId: bill.id,
  };

  const updatedBill: Bill =
    bill.recurrence === 'none'
      ? {
          ...bill,
          status: 'paid',
          paidDate: today,
          linkedTransactionId: newTransactionId,
        }
      : {
          ...bill,
          dueDate: advanceBillDate(bill),
          status: 'unpaid',
          paidDate: today,
          linkedTransactionId: newTransactionId,
        };

  return {
    ok: true,
    updatedBill,
    createdTransaction,
  };
}
