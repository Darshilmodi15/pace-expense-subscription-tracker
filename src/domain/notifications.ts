import type { NavScreen, PaceState, WorkspaceMode } from './types';
import { getMonthKey } from './dates';
import { evaluateAllBudgets } from './budgets';
import { getUpcomingOrOverdueRenewals } from './subscriptions';
import { evaluateBill } from './bills';
import { evaluateAllSavingsGoals } from './goals';

export type NotificationSeverity = 'danger' | 'warning' | 'info';

export interface DerivedNotification {
  id: string;
  severity: NotificationSeverity;
  title: string;
  detail: string;
  targetScreen: NavScreen;
  workspace: WorkspaceMode;
}

/**
 * Derives real, actionable alerts strictly from actual financial state.
 */
export function deriveWorkspaceNotifications(
  state: PaceState,
  today: string,
  workspace: WorkspaceMode
): DerivedNotification[] {
  const items: DerivedNotification[] = [];
  const monthKey = getMonthKey(today);
  const dismissed = new Set(state.dismissedNotificationIds);

  const scopedTxs = state.transactions.filter(
    (t) => (t.workspace ?? 'personal') === workspace
  );

  // 1. Budget alerts
  const budgets = workspace === 'personal' ? state.budgets : state.business.budgets;
  const budgetEval = evaluateAllBudgets(scopedTxs, budgets, monthKey);
  for (const alert of budgetEval.alerts) {
    const id = `budget:${workspace}:${monthKey}:${alert.scope}:${alert.status}`;
    if (dismissed.has(id)) continue;
    const scopeLabel = alert.scope === 'overall' ? 'Overall budget' : `${alert.scope} budget`;
    const pct = Math.round(alert.evaluation.percentUsed ?? 100);
    items.push({
      id,
      severity: alert.status === 'exceeded' ? 'danger' : 'warning',
      title:
        alert.status === 'exceeded'
          ? `${scopeLabel} exceeded (${pct}%)`
          : `${scopeLabel} nearing limit (${pct}%)`,
      detail: 'Review carry-over and remaining allowance before spending more.',
      targetScreen: 'budgets',
      workspace,
    });
  }

  // 2. Bills due soon or overdue
  for (const bill of state.bills) {
    if (bill.workspace !== workspace || bill.status === 'paid') continue;
    const evaluated = evaluateBill(bill, today);
    if (evaluated.urgency === 'overdue' || evaluated.urgency === 'due-soon') {
      const id = `bill:${bill.id}:${bill.dueDate}:${evaluated.urgency}`;
      if (dismissed.has(id)) continue;
      items.push({
        id,
        severity: evaluated.urgency === 'overdue' ? 'danger' : 'warning',
        title:
          evaluated.urgency === 'overdue'
            ? `Bill overdue: ${bill.name}`
            : `Bill due soon: ${bill.name}`,
        detail:
          evaluated.daysUntilDue < 0
            ? `${Math.abs(evaluated.daysUntilDue)} day(s) past due (${bill.dueDate}).`
            : evaluated.daysUntilDue === 0
              ? 'Due today.'
              : `Due in ${evaluated.daysUntilDue} day(s) on ${bill.dueDate}.`,
        targetScreen: 'bills',
        workspace,
      });
    }
  }

  if (workspace === 'personal') {
    // 3. Subscriptions due within 7 days or overdue
    const renewals = getUpcomingOrOverdueRenewals(
      state.subscriptions,
      today,
      scopedTxs
    );
    for (const { subscription, info } of renewals) {
      const id = `sub:${subscription.id}:${subscription.nextRenewalDate}:${info.urgency}`;
      if (dismissed.has(id)) continue;
      items.push({
        id,
        severity: info.urgency === 'overdue' ? 'danger' : 'warning',
        title:
          info.urgency === 'overdue'
            ? `Overdue renewal: ${subscription.name}`
            : `Upcoming renewal: ${subscription.name}`,
        detail:
          (info.daysUntil ?? 0) < 0
            ? `Overdue by ${Math.abs(info.daysUntil ?? 0)} day(s). Mark paid or pause.`
            : (info.daysUntil ?? 0) === 0
              ? 'Renews today.'
              : `Renews in ${info.daysUntil ?? 0} day(s) on ${subscription.nextRenewalDate}.`,
        targetScreen: 'subscriptions',
        workspace: 'personal',
      });
    }

    // 4. Behind-schedule savings goals
    const goalsSummary = evaluateAllSavingsGoals(state.savingsGoals, today);
    for (const ev of goalsSummary.evaluations) {
      if (ev.status !== 'behind') continue;
      const id = `goal:${ev.goal.id}:behind`;
      if (dismissed.has(id)) continue;
      items.push({
        id,
        severity: 'info',
        title: `Savings goal behind pace: ${ev.goal.name}`,
        detail: `Currently ${ev.progressPercent}% funded ahead of ${ev.goal.targetDate}.`,
        targetScreen: 'goals',
        workspace: 'personal',
      });
    }
  } else {
    // Business notifications: pending approvals & overdue invoices
    const pendingReqs = state.business.expenseRequests.filter(
      (r) => r.status === 'pending'
    );
    if (pendingReqs.length > 0) {
      const id = `biz:approvals:pending:${pendingReqs.length}`;
      if (!dismissed.has(id)) {
        items.push({
          id,
          severity: 'warning',
          title: `${pendingReqs.length} expense request(s) awaiting approval`,
          detail: 'Review team submissions in Expenses & Approvals.',
          targetScreen: 'business_approvals',
          workspace: 'business',
        });
      }
    }

    for (const inv of state.business.invoices) {
      if (inv.status === 'paid') continue;
      if (inv.status === 'overdue' || (inv.status === 'sent' && inv.dueDate < today)) {
        const id = `biz:invoice:${inv.id}:overdue`;
        if (dismissed.has(id)) continue;
        items.push({
          id,
          severity: 'danger',
          title: `Overdue invoice: ${inv.invoiceNumber}`,
          detail: `${inv.contactName} (${inv.direction}) was due ${inv.dueDate}.`,
          targetScreen: 'business_invoices',
          workspace: 'business',
        });
      }
    }
  }

  return items;
}
