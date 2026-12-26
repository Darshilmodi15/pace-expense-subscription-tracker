import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type TransactionCategory,
  type TransactionType,
} from '../domain/types';
import { isValidDateString } from '../domain/dates';
import { formatPaiseForInput, parseRupeesInput } from '../domain/money';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';

export const QuickAddModal: React.FC = () => {
  const {
    quickAddOpen,
    editingTransaction,
    closeQuickAdd,
    saveTransaction,
    recordAccountTransfer,
    workspaceMode,
    today,
    state,
    t,
  } = useApp();

  const lang = state.preferences.language;

  const workspaceAccounts = useMemo(
    () => state.accounts.filter((a) => a.workspace === workspaceMode),
    [state.accounts, workspaceMode]
  );

  const [type, setType] = useState<TransactionType>('expense');
  const [date, setDate] = useState<string>(today);
  const [category, setCategory] = useState<TransactionCategory>('Food');
  const [amountRaw, setAmountRaw] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [recurring, setRecurring] = useState<boolean>(false);
  const [accountId, setAccountId] = useState<string>('');
  const [transferToAccountId, setTransferToAccountId] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!quickAddOpen) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setDate(editingTransaction.date);
      setCategory(editingTransaction.category);
      setAmountRaw(formatPaiseForInput(editingTransaction.amountPaise));
      setNote(editingTransaction.note);
      setRecurring(editingTransaction.recurring);
      setAccountId(editingTransaction.accountId ?? workspaceAccounts[0]?.id ?? '');
      setTransferToAccountId(
        editingTransaction.transferToAccountId ?? workspaceAccounts[1]?.id ?? ''
      );
    } else {
      setType('expense');
      setDate(today);
      setCategory('Food');
      setAmountRaw('');
      setNote('');
      setRecurring(false);
      setAccountId(workspaceAccounts[0]?.id ?? '');
      setTransferToAccountId(workspaceAccounts[1]?.id ?? '');
    }
    setErrors({});
  }, [quickAddOpen, editingTransaction, today, workspaceAccounts]);

  useEffect(() => {
    if (!quickAddOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuickAdd();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickAddOpen, closeQuickAdd]);

  if (!quickAddOpen) return null;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    if (nextType === 'income') {
      setCategory('Income');
    } else if (nextType === 'transfer') {
      setCategory('Transfer');
      setRecurring(false);
    } else if (category === 'Income' || category === 'Transfer') {
      setCategory('Food');
    }
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!isValidDateString(date)) {
      nextErrors.date = t('errValidDate');
    }

    const amountPaise = parseRupeesInput(amountRaw, false);
    if (amountPaise === null || amountPaise <= 0) {
      nextErrors.amount = t('errPositiveAmount');
    }

    if (type === 'transfer') {
      if (!accountId || !transferToAccountId) {
        nextErrors.transfer = 'Select both source and destination accounts.';
      } else if (accountId === transferToAccountId) {
        nextErrors.transfer = 'Source and destination accounts must be different.';
      }
    } else {
      if (type === 'income' && category !== 'Income') {
        nextErrors.category = t('errCategoryMismatch');
      }
      if (type === 'expense' && !EXPENSE_CATEGORIES.includes(category as ExpenseCategory)) {
        nextErrors.category = t('errCategoryMismatch');
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    if (type === 'transfer' && !editingTransaction) {
      const ok = recordAccountTransfer({
        fromAccountId: accountId,
        toAccountId: transferToAccountId,
        amountPaise: amountPaise!,
        date,
        note,
      });
      if (ok) closeQuickAdd();
      return;
    }

    saveTransaction(
      {
        date,
        type,
        category: type === 'transfer' ? 'Transfer' : category,
        amountPaise: amountPaise!,
        note: note.trim(),
        recurring: type === 'transfer' ? false : recurring,
        workspace: workspaceMode,
        accountId: accountId || undefined,
        transferToAccountId: type === 'transfer' ? transferToAccountId || undefined : undefined,
      },
      editingTransaction?.id
    );
    closeQuickAdd();
  };

  const canTransfer = workspaceAccounts.length >= 2;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={closeQuickAdd}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E4E7EC] dark:border-[#252A34]">
          <h2
            id="tx-modal-title"
            className="font-display text-lg font-bold text-[#10141B] dark:text-[#F3F5F8]"
          >
            {editingTransaction ? t('editTransactionTitle') : t('newTransactionTitle')}
          </h2>
          <button
            type="button"
            onClick={closeQuickAdd}
            aria-label={t('close')}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#6B7280] hover:text-[#10141B] dark:text-[#9AA3B2] dark:hover:text-[#F3F5F8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {/* Segmented Type Selector */}
          <div>
            <span className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
              {t('fieldType')}
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#EEF1F5] dark:bg-[#1C2028]">
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  type === 'expense'
                    ? 'bg-white dark:bg-[#2A303C] text-[#10141B] dark:text-[#F3F5F8] shadow-xs'
                    : 'text-[#6B7280] dark:text-[#9AA3B2]'
                }`}
              >
                {t('expense')}
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  type === 'income'
                    ? 'bg-white dark:bg-[#2A303C] text-[#0A875D] dark:text-[#2EE6A6] shadow-xs'
                    : 'text-[#6B7280] dark:text-[#9AA3B2]'
                }`}
              >
                {t('income')}
              </button>
              <button
                type="button"
                disabled={!canTransfer}
                onClick={() => handleTypeChange('transfer')}
                className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-40 ${
                  type === 'transfer'
                    ? 'bg-white dark:bg-[#2A303C] text-sky-600 dark:text-sky-400 shadow-xs'
                    : 'text-[#6B7280] dark:text-[#9AA3B2]'
                }`}
              >
                {t('transfer')}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Amount */}
            <div>
              <label
                htmlFor="tx-amount"
                className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5"
              >
                {t('fieldAmount')}
              </label>
              <input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amountRaw}
                onChange={(e) => {
                  setAmountRaw(e.target.value);
                  if (errors.amount) setErrors((prev) => ({ ...prev, amount: '' }));
                }}
                autoFocus
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-base font-semibold text-[#10141B] dark:text-[#F3F5F8] tabular-nums"
              />
              {errors.amount && (
                <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.amount}
                </p>
              )}
            </div>

            {/* Date */}
            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5"
              >
                {t('fieldDate')}
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
                }}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm text-[#10141B] dark:text-[#F3F5F8]"
              />
              {errors.date && (
                <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.date}
                </p>
              )}
            </div>
          </div>

          {type === 'transfer' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="tx-from-account"
                  className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5"
                >
                  From Account
                </label>
                <select
                  id="tx-from-account"
                  value={accountId}
                  onChange={(e) => {
                    setAccountId(e.target.value);
                    setErrors((prev) => ({ ...prev, transfer: '' }));
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm text-[#10141B] dark:text-[#F3F5F8]"
                >
                  {workspaceAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="tx-to-account"
                  className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5"
                >
                  To Account
                </label>
                <select
                  id="tx-to-account"
                  value={transferToAccountId}
                  onChange={(e) => {
                    setTransferToAccountId(e.target.value);
                    setErrors((prev) => ({ ...prev, transfer: '' }));
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm text-[#10141B] dark:text-[#F3F5F8]"
                >
                  {workspaceAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>
              {errors.transfer && (
                <p role="alert" className="sm:col-span-2 text-xs text-rose-600 dark:text-rose-400">
                  {errors.transfer}
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Category */}
              <div>
                <label
                  htmlFor="tx-category"
                  className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5"
                >
                  {t('fieldCategory')}
                </label>
                <select
                  id="tx-category"
                  value={category}
                  disabled={type === 'income'}
                  onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm text-[#10141B] dark:text-[#F3F5F8] disabled:opacity-70"
                >
                  {type === 'income' ? (
                    <option value="Income">{translateCategory(lang, 'Income')}</option>
                  ) : (
                    EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {translateCategory(lang, cat)}
                      </option>
                    ))
                  )}
                </select>
                {errors.category && (
                  <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.category}
                  </p>
                )}
              </div>

              {/* Account */}
              {workspaceAccounts.length > 0 && (
                <div>
                  <label
                    htmlFor="tx-account"
                    className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5"
                  >
                    Account
                  </label>
                  <select
                    id="tx-account"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm text-[#10141B] dark:text-[#F3F5F8]"
                  >
                    <option value="">Unassigned</option>
                    {workspaceAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Note */}
          <div>
            <label
              htmlFor="tx-note"
              className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5"
            >
              {t('fieldNote')}
            </label>
            <input
              id="tx-note"
              type="text"
              placeholder={
                type === 'transfer' ? 'e.g. Monthly savings sweep' : t('fieldNotePlaceholder')
              }
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={140}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm text-[#10141B] dark:text-[#F3F5F8]"
            />
          </div>

          {/* Recurring checkbox (only for expense/income) */}
          {type !== 'transfer' && (
            <label className="flex items-start gap-3 p-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#252A34] cursor-pointer">
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#0A875D] dark:accent-[#2EE6A6]"
              />
              <div>
                <span className="text-sm font-medium block text-[#10141B] dark:text-[#F3F5F8]">
                  {t('fieldRecurring')}
                </span>
                <span className="text-xs text-[#6B7280] dark:text-[#848E9F] leading-snug block mt-0.5">
                  {t('fieldRecurringHelp')}
                </span>
              </div>
            </label>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={closeQuickAdd}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] text-sm font-medium hover:bg-[#EEF1F5] dark:hover:bg-[#1E232D] transition-colors cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-sm font-semibold transition-colors cursor-pointer"
            >
              {t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
