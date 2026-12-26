import type {
  AuditEvent,
  BusinessExpenseRequest,
  BusinessRole,
  BusinessWorkspaceState,
  Invoice,
  TeamMember,
  Transaction,
} from './types';

export interface RolePermissions {
  canViewWorkspace: boolean;
  canSubmitExpenses: boolean;
  canApproveExpenses: boolean;
  canManageInvoices: boolean;
  canManageTeam: boolean;
  canViewAuditLog: boolean;
  canExportReports: boolean;
}

export const ROLE_LABELS: Record<BusinessRole, string> = {
  owner: 'Owner',
  org_admin: 'Organization Admin',
  finance_admin: 'Finance Admin',
  finance_manager: 'Finance Manager',
  accountant: 'Accountant',
  approver: 'Approver',
  employee: 'Employee',
  viewer: 'Viewer',
};

export function getRolePermissions(role: BusinessRole): RolePermissions {
  switch (role) {
    case 'owner':
    case 'org_admin':
      return {
        canViewWorkspace: true,
        canSubmitExpenses: true,
        canApproveExpenses: true,
        canManageInvoices: true,
        canManageTeam: true,
        canViewAuditLog: true,
        canExportReports: true,
      };
    case 'finance_admin':
    case 'finance_manager':
      return {
        canViewWorkspace: true,
        canSubmitExpenses: true,
        canApproveExpenses: true,
        canManageInvoices: true,
        canManageTeam: false,
        canViewAuditLog: true,
        canExportReports: true,
      };
    case 'accountant':
      return {
        canViewWorkspace: true,
        canSubmitExpenses: true,
        canApproveExpenses: false,
        canManageInvoices: true,
        canManageTeam: false,
        canViewAuditLog: true,
        canExportReports: true,
      };
    case 'approver':
      return {
        canViewWorkspace: true,
        canSubmitExpenses: true,
        canApproveExpenses: true,
        canManageInvoices: false,
        canManageTeam: false,
        canViewAuditLog: false,
        canExportReports: false,
      };
    case 'employee':
      return {
        canViewWorkspace: true,
        canSubmitExpenses: true,
        canApproveExpenses: false,
        canManageInvoices: false,
        canManageTeam: false,
        canViewAuditLog: false,
        canExportReports: false,
      };
    case 'viewer':
    default:
      return {
        canViewWorkspace: true,
        canSubmitExpenses: false,
        canApproveExpenses: false,
        canManageInvoices: false,
        canManageTeam: false,
        canViewAuditLog: false,
        canExportReports: false,
      };
  }
}

export interface ReviewExpenseDecisionResult {
  ok: boolean;
  error?: string;
  updatedRequest?: BusinessExpenseRequest;
  createdTransaction?: Transaction;
  auditEvent?: AuditEvent;
}

/**
 * Enforces role-based approval permissions and separation-of-duties (blocks self-approval).
 * Approved requests automatically post one linked business expense transaction and append an audit event.
 */
export function reviewBusinessExpenseRequest(params: {
  request: BusinessExpenseRequest;
  reviewer: TeamMember;
  decision: 'approved' | 'rejected';
  comment: string;
  today: string;
  newTransactionId: string;
  newAuditId: string;
  businessAccountId?: string;
}): ReviewExpenseDecisionResult {
  const {
    request,
    reviewer,
    decision,
    comment,
    today,
    newTransactionId,
    newAuditId,
    businessAccountId,
  } = params;

  const perms = getRolePermissions(reviewer.role);
  if (!perms.canApproveExpenses) {
    return {
      ok: false,
      error: `${ROLE_LABELS[reviewer.role]} role is not authorized to approve or reject expenses.`,
    };
  }
  if (request.status !== 'pending') {
    return {
      ok: false,
      error: `Expense request is already ${request.status}.`,
    };
  }
  if (request.submittedByMemberId === reviewer.id) {
    return {
      ok: false,
      error: 'Separation of duties: a team member cannot approve or reject their own expense submission.',
    };
  }

  let createdTransaction: Transaction | undefined;
  if (decision === 'approved') {
    createdTransaction = {
      id: newTransactionId,
      date: today,
      type: 'expense',
      category: request.category,
      amountPaise: request.amountPaise,
      note: `${request.vendorName} — ${request.note} (${request.department})`,
      recurring: false,
      workspace: 'business',
      accountId: businessAccountId,
      linkedExpenseRequestId: request.id,
    };
  }

  const updatedRequest: BusinessExpenseRequest = {
    ...request,
    status: decision,
    reviewedByMemberId: reviewer.id,
    reviewedDate: today,
    reviewComment: comment.trim() || undefined,
    linkedTransactionId: createdTransaction?.id,
  };

  const auditEvent: AuditEvent = {
    id: newAuditId,
    timestampIso: `${today}T12:00:00+05:30`,
    actorName: reviewer.name,
    actorRole: reviewer.role,
    workspace: 'business',
    action: decision === 'approved' ? 'expense.approved' : 'expense.rejected',
    targetType: 'expense_request',
    targetId: request.id,
    summary: `${decision === 'approved' ? 'Approved' : 'Rejected'} ${request.vendorName} expense (${request.department})${comment.trim() ? `: ${comment.trim()}` : ''}`,
  };

  return {
    ok: true,
    updatedRequest,
    createdTransaction,
    auditEvent,
  };
}

export interface BusinessFinancialSummary {
  totalReceivablesOpenPaise: number;
  totalPayablesOpenPaise: number;
  overdueInvoiceCount: number;
  pendingApprovalCount: number;
  pendingApprovalTotalPaise: number;
  approvedExpenseCount: number;
}

export function calculateBusinessSummary(
  business: BusinessWorkspaceState,
  today: string
): BusinessFinancialSummary {
  let totalReceivablesOpenPaise = 0;
  let totalPayablesOpenPaise = 0;
  let overdueInvoiceCount = 0;

  for (const inv of business.invoices) {
    if (inv.status === 'paid') continue;
    if (inv.direction === 'receivable') {
      totalReceivablesOpenPaise += inv.amountPaise;
    } else {
      totalPayablesOpenPaise += inv.amountPaise;
    }
    if (inv.status === 'overdue' || (inv.status === 'sent' && inv.dueDate < today)) {
      overdueInvoiceCount += 1;
    }
  }

  let pendingApprovalCount = 0;
  let pendingApprovalTotalPaise = 0;
  let approvedExpenseCount = 0;

  for (const req of business.expenseRequests) {
    if (req.status === 'pending') {
      pendingApprovalCount += 1;
      pendingApprovalTotalPaise += req.amountPaise;
    } else if (req.status === 'approved') {
      approvedExpenseCount += 1;
    }
  }

  return {
    totalReceivablesOpenPaise,
    totalPayablesOpenPaise,
    overdueInvoiceCount,
    pendingApprovalCount,
    pendingApprovalTotalPaise,
    approvedExpenseCount,
  };
}

export function markInvoicePaid(params: {
  invoice: Invoice;
  actor: TeamMember;
  today: string;
  newTransactionId: string;
  newAuditId: string;
  businessAccountId?: string;
}): {
  ok: boolean;
  error?: string;
  updatedInvoice?: Invoice;
  createdTransaction?: Transaction;
  auditEvent?: AuditEvent;
} {
  const { invoice, actor, today, newTransactionId, newAuditId, businessAccountId } = params;
  if (!getRolePermissions(actor.role).canManageInvoices) {
    return { ok: false, error: `${ROLE_LABELS[actor.role]} cannot mark invoices paid.` };
  }
  if (invoice.status === 'paid') {
    return { ok: false, error: 'Invoice is already marked paid.' };
  }

  const createdTransaction: Transaction = {
    id: newTransactionId,
    date: today,
    type: invoice.direction === 'receivable' ? 'income' : 'expense',
    category: invoice.direction === 'receivable' ? 'Income' : 'Bills',
    amountPaise: invoice.amountPaise,
    note: `${invoice.invoiceNumber} — ${invoice.contactName}`,
    recurring: false,
    workspace: 'business',
    accountId: businessAccountId,
    linkedInvoiceId: invoice.id,
  };

  const updatedInvoice: Invoice = {
    ...invoice,
    status: 'paid',
    paidDate: today,
    linkedTransactionId: newTransactionId,
  };

  const auditEvent: AuditEvent = {
    id: newAuditId,
    timestampIso: `${today}T12:00:00+05:30`,
    actorName: actor.name,
    actorRole: actor.role,
    workspace: 'business',
    action: 'invoice.marked_paid',
    targetType: 'invoice',
    targetId: invoice.id,
    summary: `Marked ${invoice.direction} invoice ${invoice.invoiceNumber} (${invoice.contactName}) as paid`,
  };

  return { ok: true, updatedInvoice, createdTransaction, auditEvent };
}
