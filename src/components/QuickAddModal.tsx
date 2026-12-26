import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, Sparkles, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type TransactionCategory,
  type TransactionType,
} from '../domain/types';
import { isValidDateString } from '../domain/dates';
import { formatINR, formatPaiseForInput, parseRupeesInput } from '../domain/money';
import {
  autoCategorizeIndianMerchant,
  parseNaturalLanguageTransaction,
} from '../domain/smartParser';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';

export const QuickAddModal: React.FC = () => {
  const {
    quickAddOpen,
    editingTransaction,
    quickAddPrefill,
    closeQuickAdd,
    openAffordability,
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

  const [smartInput, setSmartInput] = useState('');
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
    setSmartInput('');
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
    } else if (quickAddPrefill) {
      const nextType = quickAddPrefill.type ?? 'expense';
      setType(nextType);
      setDate(quickAddPrefill.date ?? today);
      setCategory(
        quickAddPrefill.category ?? (nextType === 'income' ? 'Income' : 'Food')
      );
      setAmountRaw(
        quickAddPrefill.amountPaise ? formatPaiseForInput(quickAddPrefill.amountPaise) : ''
      );
      setNote(quickAddPrefill.note ?? '');
      setRecurring(Boolean(quickAddPrefill.recurring));
      setAccountId(quickAddPrefill.accountId ?? workspaceAccounts[0]?.id ?? '');
      setTransferToAccountId(workspaceAccounts[1]?.id ?? '');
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
  }, [quickAddOpen, editingTransaction, quickAddPrefill, today, workspaceAccounts]);

  useEffect(() => {
    if (!quickAddOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuickAdd();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickAddOpen, closeQuickAdd]);

  const parsedSmart = useMemo(() => {
    if (!smartInput.trim()) return null;
    return parseNaturalLanguageTransaction(smartInput, today);
  }, [smartInput, today]);

  if (!quickAddOpen) return null;

  const applySmartParse = () => {
    if (!parsedSmart) return;
    setType(parsedSmart.type);
    setCategory(parsedSmart.category);
    setDate(parsedSmart.date);
    if (parsedSmart.amountPaise) {
      setAmountRaw(formatPaiseForInput(parsedSmart.amountPaise));
    }
    setNote(parsedSmart.note);
    setErrors({});
  };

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

  const handleNoteChange = (val: string) => {
    setNote(val);
    // Gentle merchant auto-categorization when typing a new expense note
    if (!editingTransaction && type === 'expense' && val.trim().length >= 3) {
      const detected = autoCategorizeIndianMerchant(val);
      if (detected) setCategory(detected);
    }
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#090C14]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={closeQuickAdd}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E6E4DD] dark:border-[#1E293B]">
          <div>
            <h2
              id="tx-modal-title"
              className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              {editingTransaction ? t('editTransactionTitle') : t('newTransactionTitle')}
            </h2>
            {!editingTransaction && workspaceMode === 'personal' && (
              <button
                type="button"
                onClick={() => {
                  closeQuickAdd();
                  openAffordability();
                }}
                className="mt-0.5 text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('affordabilityTitle')}</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={closeQuickAdd}
            aria-label={t('close')}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Natural-Language Smart Quick-Add Bar (for new entries) */}
        {!editingTransaction && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#EEF2FF]/70 dark:bg-[#171F30] border border-[#4338CA]/20 dark:border-[#6366F1]/30 space-y-2.5">
            <label
              htmlFor="smart-nl-input"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#3730A3] dark:text-[#A5B4FC]"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('smartQuickAddLabel')}</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="smart-nl-input"
                type="text"
                value={smartInput}
                onChange={(e) => setSmartInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && parsedSmart?.amountPaise) {
                    e.preventDefault();
                    applySmartParse();
                  }
                }}
                placeholder={t('smartQuickAddPlaceholder')}
                className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#232F46] text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
              <button
                type="button"
                disabled={!parsedSmart || !parsedSmart.amountPaise}
                onClick={applySmartParse}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                {t('smartApply')}
              </button>
            </div>
            {parsedSmart && parsedSmart.amountPaise && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#3730A3] dark:text-[#A5B4FC]">
                <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#111623] border border-[#4338CA]/20">
                  {formatINR(parsedSmart.amountPaise, { lang })}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#111623] border border-[#4338CA]/20">
                  {translateCategory(lang, parsedSmart.category)}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#111623] border border-[#4338CA]/20">
                  {parsedSmart.date}
                </span>
                <span className="font-sans truncate max-w-[180px] opacity-85">
                  “{parsedSmart.note}”
                </span>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {/* Segmented Type Selector */}
          <div>
            <span className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
              {t('fieldType')}
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F2F1EC] dark:bg-[#171F30]">
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  type === 'expense'
                    ? 'bg-white dark:bg-[#232F46] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {t('expense')}
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  type === 'income'
                    ? 'bg-white dark:bg-[#232F46] text-[#047857] dark:text-[#34D399] shadow-xs'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {t('income')}
              </button>
              <button
                type="button"
                disabled={!canTransfer}
                onClick={() => handleTypeChange('transfer')}
                className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-40 ${
                  type === 'transfer'
                    ? 'bg-white dark:bg-[#232F46] text-[#0EA5E9] dark:text-[#38BDF8] shadow-xs'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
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
                className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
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
                className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
              />
              {errors.amount && (
                <p role="alert" className="mt-1 text-xs text-[#BE123C] dark:text-[#FB7185]">
                  {errors.amount}
                </p>
              )}
            </div>

            {/* Date */}
            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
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
                className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
              {errors.date && (
                <p role="alert" className="mt-1 text-xs text-[#BE123C] dark:text-[#FB7185]">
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
                  className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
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
                  className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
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
                  className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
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
                  className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {workspaceAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>
              {errors.transfer && (
                <p role="alert" className="sm:col-span-2 text-xs text-[#BE123C] dark:text-[#FB7185]">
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
                  className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
                >
                  {t('fieldCategory')}
                </label>
                <select
                  id="tx-category"
                  value={category}
                  disabled={type === 'income'}
                  onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                  className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-70"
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
                  <p role="alert" className="mt-1 text-xs text-[#BE123C] dark:text-[#FB7185]">
                    {errors.category}
                  </p>
                )}
              </div>

              {/* Account */}
              {workspaceAccounts.length > 0 && (
                <div>
                  <label
                    htmlFor="tx-account"
                    className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
                  >
                    Account
                  </label>
                  <select
                    id="tx-account"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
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
              className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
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
              onChange={(e) => handleNoteChange(e.target.value)}
              maxLength={140}
              className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>

          {/* Recurring checkbox (only for expense/income) */}
          {type !== 'transfer' && (
            <label className="flex items-start gap-3 p-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] cursor-pointer">
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#4338CA] dark:accent-[#6366F1]"
              />
              <div>
                <span className="text-sm font-medium block text-[#0F172A] dark:text-[#F8FAFC]">
                  {t('fieldRecurring')}
                </span>
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-snug block mt-0.5">
                  {t('fieldRecurringHelp')}
                </span>
              </div>
            </label>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={closeQuickAdd}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] transition-colors cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
