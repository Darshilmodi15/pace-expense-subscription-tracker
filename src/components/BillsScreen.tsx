import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Receipt, Trash2, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type Bill,
  type BillRecurrence,
  type ExpenseCategory,
} from '../domain/types';
import { evaluateBill } from '../domain/bills';
import { formatINR, parseRupeesInput } from '../domain/money';
import { formatDisplayDate } from '../domain/dates';
import { translateCategory } from '../i18n/translations';
import { useApp } from '../contexts/AppContext';

export const BillsScreen: React.FC = () => {
  const { state, today, workspaceMode, saveBill, deleteBill, payBillNow } = useApp();
  const lang = state.preferences.language;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Bill | null>(null);
  const [name, setName] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [category, setCategory] = useState<ExpenseCategory>('Bills');
  const [recurrence, setRecurrence] = useState<BillRecurrence>('monthly');
  const [note, setNote] = useState('');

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
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountPaise = parseRupeesInput(amountRaw, false);
    if (!name.trim() || !amountPaise || amountPaise <= 0) return;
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Bills &amp; Obligations
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
            Track utility, insurance, tax, and recurring bills — mark paid in one click to log an
            expense and advance the next due date.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Bill</span>
        </button>
      </div>

      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
            Total Open Bills ({workspaceMode})
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {formatINR(totalUnpaidPaise, { lang })}
          </div>
        </div>
        <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
          {scopedBills.filter((b) => b.urgency === 'overdue').length} overdue ·{' '}
          {scopedBills.filter((b) => b.urgency === 'due-soon').length} due within 7 days
        </div>
      </section>

      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] overflow-hidden">
        {scopedBills.length === 0 ? (
          <div className="p-12 text-center">
            <Receipt className="mx-auto h-8 w-8 text-[#9AA3B2]" />
            <p className="mt-3 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
              No bills scheduled in this workspace.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]">
            {scopedBills.map(({ bill, daysUntilDue, urgency }) => (
              <li
                key={bill.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#10141B] dark:text-[#F3F5F8]">
                    {bill.name}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#848E9F]">
                    <span
                      className={`font-semibold ${
                        urgency === 'overdue'
                          ? 'text-rose-600 dark:text-rose-400'
                          : urgency === 'due-soon'
                            ? 'text-amber-600 dark:text-amber-400'
                            : urgency === 'paid'
                              ? 'text-[#0A875D] dark:text-[#2EE6A6]'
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
                    <span className="font-mono">{formatDisplayDate(bill.dueDate, lang, 'medium')}</span>
                    <span>·</span>
                    <span>{translateCategory(lang, bill.category)}</span>
                    <span>·</span>
                    <span className="capitalize">{bill.recurrence}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono text-base font-bold tabular-nums">
                    {formatINR(bill.amountPaise, { lang })}
                  </span>
                  {bill.status === 'unpaid' ? (
                    <button
                      type="button"
                      onClick={() => payBillNow(bill.id)}
                      className="min-h-[38px] px-3.5 rounded-lg bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      Mark Paid
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Settled</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteBill(bill.id)}
                    aria-label={`Delete ${bill.name}`}
                    className="h-9 w-9 flex items-center justify-center rounded-lg text-[#6B7280] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E7EC] dark:border-[#252A34]">
              <h2 className="font-display text-lg font-bold">Add Scheduled Bill</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-[#6B7280]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Bill Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Electricity Bill or Quarterly Tax"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Amount (INR)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amountRaw}
                    onChange={(e) => setAmountRaw(e.target.value)}
                    placeholder="2500"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Recurrence</label>
                  <select
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value as BillRecurrence)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                  >
                    <option value="none">One-time</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#DCE2EA] dark:border-[#2C323E] text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-sm font-semibold"
                >
                  Save Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
