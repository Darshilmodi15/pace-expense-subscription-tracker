import type { NavScreen, PaceState, WorkspaceMode } from './types';

export type SearchResultKind =
  | 'transaction'
  | 'account'
  | 'subscription'
  | 'bill'
  | 'goal'
  | 'expense_request'
  | 'invoice'
  | 'contact';

export interface GlobalSearchResult {
  id: string;
  kind: SearchResultKind;
  title: string;
  subtitle: string;
  amountPaise?: number;
  date?: string;
  targetScreen: NavScreen;
  workspace: WorkspaceMode;
}

/**
 * Searches across active workspace records only, preserving strict workspace separation.
 */
export function searchWorkspaceRecords(
  state: PaceState,
  query: string,
  workspace: WorkspaceMode,
  limit = 24
): GlobalSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const results: GlobalSearchResult[] = [];

  for (const tx of state.transactions) {
    const txWorkspace: WorkspaceMode = tx.workspace ?? 'personal';
    if (txWorkspace !== workspace) continue;
    if (
      tx.note.toLowerCase().includes(q) ||
      tx.category.toLowerCase().includes(q) ||
      tx.date.includes(q) ||
      tx.type.toLowerCase().includes(q)
    ) {
      results.push({
        id: `tx:${tx.id}`,
        kind: 'transaction',
        title: tx.note || tx.category,
        subtitle: `${tx.category} · ${tx.date}`,
        amountPaise: tx.amountPaise,
        date: tx.date,
        targetScreen: 'transactions',
        workspace,
      });
    }
  }

  for (const acc of state.accounts) {
    if (acc.workspace !== workspace) continue;
    if (
      acc.name.toLowerCase().includes(q) ||
      acc.institution.toLowerCase().includes(q) ||
      acc.kind.replace('_', ' ').toLowerCase().includes(q)
    ) {
      results.push({
        id: `acc:${acc.id}`,
        kind: 'account',
        title: acc.name,
        subtitle: `${acc.institution} · ${acc.kind.replace('_', ' ')}`,
        targetScreen: 'accounts',
        workspace,
      });
    }
  }

  for (const bill of state.bills) {
    if (bill.workspace !== workspace) continue;
    if (
      bill.name.toLowerCase().includes(q) ||
      bill.category.toLowerCase().includes(q) ||
      (bill.note ?? '').toLowerCase().includes(q)
    ) {
      results.push({
        id: `bill:${bill.id}`,
        kind: 'bill',
        title: bill.name,
        subtitle: `Due ${bill.dueDate} · ${bill.status}`,
        amountPaise: bill.amountPaise,
        date: bill.dueDate,
        targetScreen: 'bills',
        workspace,
      });
    }
  }

  if (workspace === 'personal') {
    for (const sub of state.subscriptions) {
      if (
        sub.name.toLowerCase().includes(q) ||
        sub.category.toLowerCase().includes(q) ||
        sub.cycle.toLowerCase().includes(q)
      ) {
        results.push({
          id: `sub:${sub.id}`,
          kind: 'subscription',
          title: sub.name,
          subtitle: `${sub.cycle} · Renews ${sub.nextRenewalDate}`,
          amountPaise: sub.amountPaise,
          date: sub.nextRenewalDate,
          targetScreen: 'subscriptions',
          workspace: 'personal',
        });
      }
    }

    for (const goal of state.savingsGoals) {
      if (
        goal.name.toLowerCase().includes(q) ||
        goal.description.toLowerCase().includes(q)
      ) {
        results.push({
          id: `goal:${goal.id}`,
          kind: 'goal',
          title: goal.name,
          subtitle: `Target ${goal.targetDate}`,
          amountPaise: goal.targetAmountPaise,
          date: goal.targetDate,
          targetScreen: 'goals',
          workspace: 'personal',
        });
      }
    }
  } else {
    for (const req of state.business.expenseRequests) {
      if (
        req.vendorName.toLowerCase().includes(q) ||
        req.note.toLowerCase().includes(q) ||
        req.department.toLowerCase().includes(q) ||
        req.status.toLowerCase().includes(q)
      ) {
        results.push({
          id: `req:${req.id}`,
          kind: 'expense_request',
          title: `${req.vendorName} — ${req.department}`,
          subtitle: `${req.status} · ${req.date}`,
          amountPaise: req.amountPaise,
          date: req.date,
          targetScreen: 'business_approvals',
          workspace: 'business',
        });
      }
    }

    for (const inv of state.business.invoices) {
      if (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.contactName.toLowerCase().includes(q) ||
        inv.note.toLowerCase().includes(q) ||
        inv.status.toLowerCase().includes(q)
      ) {
        results.push({
          id: `inv:${inv.id}`,
          kind: 'invoice',
          title: `${inv.invoiceNumber} · ${inv.contactName}`,
          subtitle: `${inv.direction} · Due ${inv.dueDate}`,
          amountPaise: inv.amountPaise,
          date: inv.dueDate,
          targetScreen: 'business_invoices',
          workspace: 'business',
        });
      }
    }

    for (const contact of state.business.contacts) {
      if (
        contact.name.toLowerCase().includes(q) ||
        contact.email.toLowerCase().includes(q) ||
        contact.type.toLowerCase().includes(q)
      ) {
        results.push({
          id: `contact:${contact.id}`,
          kind: 'contact',
          title: contact.name,
          subtitle: `${contact.type} · ${contact.email}`,
          targetScreen: 'business_invoices',
          workspace: 'business',
        });
      }
    }
  }

  return results.slice(0, limit);
}
