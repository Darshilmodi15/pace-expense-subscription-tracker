import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Plus,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '../domain/types';
import { getRolePermissions, ROLE_LABELS } from '../domain/business';
import { formatINR, parseRupeesInput } from '../domain/money';
import { formatDisplayDate, isValidDateString } from '../domain/dates';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';

export const BusinessApprovalsScreen: React.FC = () => {
  const {
    state,
    today,
    setActiveBusinessActor,
    submitBusinessExpense,
    reviewExpenseRequest,
  } = useApp();

  const lang = state.preferences.language;
  const biz = state.business;
  const activeActor =
    biz.teamMembers.find((m) => m.id === biz.activeActorMemberId) ?? biz.teamMembers[0];
  const perms = activeActor
    ? getRolePermissions(activeActor.role)
    : getRolePermissions('viewer');

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>(
    'all'
  );
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [vendorName, setVendorName] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [date, setDate] = useState(today);
  const [category, setCategory] = useState<ExpenseCategory>('Bills');
  const [department, setDepartment] = useState(activeActor?.department ?? 'Operations');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [reviewComments, setReviewComments] = useState<Record<string, string>>({});

  // Sync department & date when active actor or simulated today changes
  useEffect(() => {
    if (activeActor?.department) {
      setDepartment(activeActor.department);
    }
  }, [activeActor?.department]);

  useEffect(() => {
    setDate(today);
  }, [today]);

  const filteredRequests = biz.expenseRequests.filter((r) =>
    statusFilter === 'all' ? true : r.status === statusFilter
  );

  const handleSubmitExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorName.trim()) {
      setFormError('Vendor or merchant name is required.');
      return;
    }
    const paise = parseRupeesInput(amountRaw, false);
    if (paise === null || paise <= 0) {
      setFormError('Enter a valid amount above zero.');
      return;
    }
    if (!isValidDateString(date)) {
      setFormError('Enter a valid expense date.');
      return;
    }
    submitBusinessExpense({
      date,
      category,
      amountPaise: paise,
      vendorName: vendorName.trim(),
      department: department.trim() || activeActor?.department || 'Operations',
      note: note.trim() || `${vendorName.trim()} business expense`,
    });
    setVendorName('');
    setAmountRaw('');
    setNote('');
    setFormError('');
    setShowSubmitForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header + Actor Role Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Expense Approvals
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            Submit team expenses and enforce separation of duties — submitters cannot approve their own requests.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <label
              htmlFor="approvals-actor-select"
              className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap"
            >
              Acting as:
            </label>
            <select
              id="approvals-actor-select"
              value={activeActor?.id ?? ''}
              onChange={(e) => setActiveBusinessActor(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#232F46] text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
            >
              {biz.teamMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({ROLE_LABELS[m.role]})
                </option>
              ))}
            </select>
          </div>

          {perms.canSubmitExpenses && (
            <button
              type="button"
              onClick={() => setShowSubmitForm((v) => !v)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-xs"
            >
              {showSubmitForm ? (
                <>
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Close Form</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Submit Expense</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Role Context Banner */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-[#475569] dark:text-[#94A3B8]">
          <ClipboardCheck className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8] shrink-0" aria-hidden="true" />
          <span>
            Signed in as <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{activeActor?.name}</strong> (
            {activeActor ? ROLE_LABELS[activeActor.role] : 'Viewer'}) —{' '}
            {perms.canApproveExpenses
              ? 'Authorized to approve other team members’ requests.'
              : 'Can submit expenses only; approval requires Owner, Org Admin, Finance Manager, or Approver role.'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[34px] px-3 rounded-lg font-semibold capitalize transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#EEF2FF] dark:bg-[#6366F1]/20 text-[#4338CA] dark:text-[#A5B4FC]'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </section>

      {/* Submit Expense Form */}
      {showSubmitForm && (
        <form
          onSubmit={handleSubmitExpense}
          className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#4338CA]/40 dark:border-[#6366F1]/40 p-5 sm:p-6 space-y-4"
          noValidate
        >
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Submit Team Expense Request (as {activeActor?.name})
          </h2>
          {formError && (
            <p role="alert" className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="exp-vendor" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Vendor / Payee
              </label>
              <input
                id="exp-vendor"
                type="text"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                placeholder="e.g. Figma Organization"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label htmlFor="exp-amount" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Amount (INR)
              </label>
              <input
                id="exp-amount"
                type="text"
                inputMode="decimal"
                value={amountRaw}
                onChange={(e) => setAmountRaw(e.target.value)}
                placeholder="4500"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label htmlFor="exp-category" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Category
              </label>
              <select
                id="exp-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {translateCategory(lang, c)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="exp-date" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Date
              </label>
              <input
                id="exp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="exp-dept" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Department / Cost Center
              </label>
              <input
                id="exp-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Engineering"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="exp-note" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Business Justification / Note
              </label>
              <input
                id="exp-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Quarterly seats renewal for product design team"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowSubmitForm(false)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold cursor-pointer"
            >
              Submit for Approval
            </button>
          </div>
        </form>
      )}

      {/* Requests Queue List */}
      <section
        data-tour="rbac-approvals"
        className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] overflow-hidden"
      >
        {filteredRequests.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
            No expense requests match the selected filter.
          </p>
        ) : (
          <ul className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]">
            {filteredRequests.map((req) => {
              const submitter = biz.teamMembers.find((m) => m.id === req.submittedByMemberId);
              const reviewer = req.reviewedByMemberId
                ? biz.teamMembers.find((m) => m.id === req.reviewedByMemberId)
                : null;
              const isSelfSubmission = activeActor?.id === req.submittedByMemberId;
              const canReviewNow =
                req.status === 'pending' && perms.canApproveExpenses && !isSelfSubmission;

              return (
                <li key={req.id} className="p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {req.vendorName}
                        </span>
                        <span
                          className={`text-xs font-semibold capitalize ${
                            req.status === 'approved'
                              ? 'text-[#047857] dark:text-[#34D399]'
                              : req.status === 'rejected'
                                ? 'text-[#BE123C] dark:text-[#FB7185]'
                                : 'text-[#B45309] dark:text-[#FBBF24]'
                          }`}
                        >
                          · {req.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm text-[#475569] dark:text-[#94A3B8]">
                        {req.note}
                      </p>
                      <div className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] flex flex-wrap items-center gap-2">
                        <span>Submitted by {submitter?.name ?? 'Member'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{req.department}</span>
                        <span aria-hidden="true">·</span>
                        <span>{translateCategory(lang, req.category)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDisplayDate(req.date, lang, 'medium')}
                        </span>
                      </div>
                    </div>

                    <div className="font-mono text-lg font-bold tabular-nums whitespace-nowrap text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                      {formatINR(req.amountPaise, { lang })}
                    </div>
                  </div>

                  {req.status === 'pending' ? (
                    <div className="pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      {canReviewNow ? (
                        <>
                          <input
                            type="text"
                            aria-label={`Review note for ${req.vendorName}`}
                            placeholder="Optional approval/rejection note for audit log..."
                            value={reviewComments[req.id] ?? ''}
                            onChange={(e) =>
                              setReviewComments((prev) => ({
                                ...prev,
                                [req.id]: e.target.value,
                              }))
                            }
                            className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                reviewExpenseRequest(
                                  req.id,
                                  'rejected',
                                  reviewComments[req.id] ?? ''
                                )
                              }
                              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 text-[#BE123C] dark:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" aria-hidden="true" />
                              <span>Reject</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                reviewExpenseRequest(
                                  req.id,
                                  'approved',
                                  reviewComments[req.id] ?? ''
                                )
                              }
                              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              <span>Approve &amp; Post</span>
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center gap-2 text-xs text-[#B45309] dark:text-[#FBBF24]">
                          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            {isSelfSubmission
                              ? 'Separation of duties active: switch active user to another authorized approver to review this submission.'
                              : 'Current role cannot approve expenses. Switch to Finance Manager or Owner above to review.'}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-[#E6E4DD] dark:border-[#1E293B] text-xs text-[#64748B] dark:text-[#94A3B8] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {req.status === 'approved' ? 'Approved' : 'Rejected'} by{' '}
                        <strong className="text-[#0F172A] dark:text-[#F8FAFC]">
                          {reviewer?.name ?? 'Approver'}
                        </strong>
                        {req.reviewedDate ? ` on ${formatDisplayDate(req.reviewedDate, lang, 'medium')}` : ''}
                        {req.reviewComment ? ` — “${req.reviewComment}”` : ''}
                      </span>
                      {req.linkedTransactionId && (
                        <span className="font-mono text-[#047857] dark:text-[#34D399]">
                          Posted to business ledger
                        </span>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
