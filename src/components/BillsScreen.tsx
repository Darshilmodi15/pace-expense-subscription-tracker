import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Pencil, Plus, Receipt, Trash2, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type Bill,
  type BillRecurrence,
  type ExpenseCategory,
} from '../domain/types';
import { evaluateBill } from '../domain/bills';
import { formatINR, formatPaiseForInput, parseRupeesInput } from '../domain/money';
import { formatDisplayDate, isValidDateString } from '../domain/dates';
import { translateCategory } from '../i18n/translations';
import { useApp } from '../contexts/AppContext';
import { ConfirmDialog } from './ConfirmDialog';

export const BillsScreen: React.FC = () => {
  const { state, today, workspaceMode, saveBill, deleteBill, payBillNow, t } = useApp();
  const lang = state.preferences.language;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Bill | null>(null);
  const [name, setName] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [category, setCategory] = useState<ExpenseCategory>('Bills');
  const [recurrence, setRecurrence] = useState<BillRecurrence>('monthly');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteBill, setConfirmDeleteBill] = useState<Bill | null>(null);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const scopedBills = useMemo(() => {
    return state.bills
      .filter((b) => b.workspace === workspaceMode)
      .map((b) => evaluateBill(b, today))
      .sort((a, b) => a.bill.dueDate.localeCompare(b.bill.dueDate));
  }, [state.bills, workspaceMode, today]);

  const totalUnpaidPaise = scopedBills
    .filter((x) => x.bill.status === 'unpaid')
    .reduce((sum, x) => sum + x.bill.amountPaise, 0);

  const openNew = () => {
    setEditing(null);
    setName('');
    setAmountRaw('');
    setDueDate(today);
    setCategory('Bills');
    setRecurrence('monthly');
    setNote('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (bill: Bill) => {
    setEditing(bill);
    setName(bill.name);
    setAmountRaw(formatPaiseForInput(bill.amountPaise));
    setDueDate(bill.dueDate);
    setCategory(bill.category);
    setRecurrence(bill.recurrence);
    setNote(bill.note ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Enter a bill name.');
      return;
    }
    const amountPaise = parseRupeesInput(amountRaw, false);
    if (!amountPaise || amountPaise <= 0) {
      setFormError(t('errPositiveAmount'));
      return;
    }
    if (!isValidDateString(dueDate)) {
      setFormError(t('errValidDate'));
      return;
    }
    saveBill(
      {
        name: name.trim(),
        amountPaise,
        dueDate,
        category,
        recurrence,
        status: editing?.status ?? 'unpaid',
        workspace: workspaceMode,
        note: note.trim() || undefined,
      },
      editing?.id
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {t('billsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            {t('billsSubtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>{t('addBill')}</span>
        </button>
      </div>

      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Total Open Bills ({workspaceMode})
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
            {formatINR(totalUnpaidPaise, { lang })}
          </div>
        </div>
        <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          {scopedBills.filter((b) => b.urgency === 'overdue').length} overdue ·{' '}
          {scopedBills.filter((b) => b.urgency === 'due-soon').length} due within 7 days
        </div>
      </section>

      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] overflow-hidden">
        {scopedBills.length === 0 ? (
          <div className="p-12 text-center">
            <Receipt className="mx-auto h-8 w-8 text-[#94A3B8]" />
            <p className="mt-3 text-sm text-[#475569] dark:text-[#94A3B8]">
              No bills scheduled in this workspace.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]">
            {scopedBills.map(({ bill, daysUntilDue, urgency }) => (
              <li
                key={bill.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {bill.name}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <span
                      className={`font-semibold ${
                        urgency === 'overdue'
                          ? 'text-[#BE123C] dark:text-[#FB7185]'
                          : urgency === 'due-soon'
                            ? 'text-[#B45309] dark:text-[#FBBF24]'
                            : urgency === 'paid'
                              ? 'text-[#047857] dark:text-[#34D399]'
                              : ''
                      }`}
                    >
                      {urgency === 'paid'
                        ? 'Paid'
                        : urgency === 'overdue'
                          ? `Overdue by ${Math.abs(daysUntilDue)}d`
                          : daysUntilDue === 0
                            ? 'Due today'
                            : `Due in ${daysUntilDue}d`}
                    </span>
                    <span>·</span>
                    <span className="font-mono">
                      {formatDisplayDate(bill.dueDate, lang, 'medium')}
                    </span>
                    <span>·</span>
                    <span>{translateCategory(lang, bill.category)}</span>
                    <span>·</span>
                    <span className="capitalize">{bill.recurrence}</span>
                    {bill.note && (
                      <>
                        <span>·</span>
                        <span className="truncate max-w-[200px]">{bill.note}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-base font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                    {formatINR(bill.amountPaise, { lang })}
                  </span>
                  {bill.status === 'unpaid' ? (
                    <button
                      type="button"
                      onClick={() => payBillNow(bill.id)}
                      className="min-h-[36px] px-3.5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      {t('markPaid')}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Settled</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(bill)}
                    aria-label={`${t('edit')} ${bill.name}`}
                    className="h-9 w-9 flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F2F1EC] hover:text-[#0F172A] dark:hover:bg-[#171F30] dark:hover:text-[#F8FAFC] cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteBill(bill)}
                    aria-label={`${t('delete')} ${bill.name}`}
                    className="h-9 w-9 flex items-center justify-center rounded-lg text-[#64748B] hover:bg-rose-50 hover:text-[#BE123C] dark:hover:bg-rose-950/30 dark:hover:text-[#FB7185] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C14]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E6E4DD] dark:border-[#1E293B]">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {editing ? 'Edit Scheduled Bill' : 'Add Scheduled Bill'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t('close')}
                className="p-1.5 rounded-lg text-[#64748B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
              <div>
                <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                  Bill Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="e.g., Electricity Bill or Quarterly Tax"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                    Amount (INR)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amountRaw}
                    onChange={(e) => {
                      setAmountRaw(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="2500"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => {
                      setDueDate(e.target.value);
                      setFormError(null);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                    {t('fieldCategory')}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {translateCategory(lang, c)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                    Recurrence
                  </label>
                  <select
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value as BillRecurrence)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    <option value="none">One-time</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t('fieldNote')}
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional consumer number or reminder"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              {formError && (
                <p role="alert" className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
                  {formError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold cursor-pointer"
                >
                  Save Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteBill !== null}
        title="Delete Bill?"
        body={`Remove "${confirmDeleteBill?.name ?? ''}" from scheduled obligations?`}
        confirmLabel={t('delete')}
        destructive
        onCancel={() => setConfirmDeleteBill(null)}
        onConfirm={() => {
          if (confirmDeleteBill) deleteBill(confirmDeleteBill.id);
          setConfirmDeleteBill(null);
        }}
      />
    </div>
  );
};
