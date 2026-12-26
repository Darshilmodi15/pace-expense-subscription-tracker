import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type BillingCycle,
  type ExpenseCategory,
  type SubscriptionStatus,
} from '../domain/types';
import { addDays, isValidDateString } from '../domain/dates';
import { formatPaiseForInput, parseRupeesInput } from '../domain/money';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';

export const SubscriptionModal: React.FC = () => {
  const {
    subscriptionModalOpen,
    editingSubscription,
    subscriptionPrefill,
    closeSubscriptionModal,
    saveSubscription,
    today,
    state,
    t,
  } = useApp();

  const lang = state.preferences.language;

  const [name, setName] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [category, setCategory] = useState<ExpenseCategory>('Bills');
  const [nextRenewalDate, setNextRenewalDate] = useState(addDays(today, 7));
  const [status, setStatus] = useState<SubscriptionStatus>('active');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!subscriptionModalOpen) return;
    if (editingSubscription) {
      setName(editingSubscription.name);
      setAmountRaw(formatPaiseForInput(editingSubscription.amountPaise));
      setCycle(editingSubscription.cycle);
      setCategory(editingSubscription.category);
      setNextRenewalDate(editingSubscription.nextRenewalDate);
      setStatus(editingSubscription.status);
    } else if (subscriptionPrefill) {
      setName(subscriptionPrefill.name ?? '');
      setAmountRaw(
        subscriptionPrefill.amountPaise
          ? formatPaiseForInput(subscriptionPrefill.amountPaise)
          : ''
      );
      setCycle(subscriptionPrefill.cycle ?? 'monthly');
      setCategory(subscriptionPrefill.category ?? 'Bills');
      setNextRenewalDate(subscriptionPrefill.nextRenewalDate ?? addDays(today, 7));
      setStatus(subscriptionPrefill.status ?? 'active');
    } else {
      setName('');
      setAmountRaw('');
      setCycle('monthly');
      setCategory('Bills');
      setNextRenewalDate(addDays(today, 7));
      setStatus('active');
    }
    setErrors({});
  }, [subscriptionModalOpen, editingSubscription, subscriptionPrefill, today]);

  useEffect(() => {
    if (!subscriptionModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSubscriptionModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [subscriptionModalOpen, closeSubscriptionModal]);

  if (!subscriptionModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!name.trim()) {
      nextErrors.name = t('errSubNameRequired');
    }
    const amountPaise = parseRupeesInput(amountRaw, false);
    if (amountPaise === null || amountPaise <= 0) {
      nextErrors.amount = t('errPositiveAmount');
    }
    if (!isValidDateString(nextRenewalDate)) {
      nextErrors.nextRenewalDate = t('errValidDate');
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    saveSubscription(
      {
        name: name.trim(),
        amountPaise: amountPaise!,
        cycle,
        category,
        nextRenewalDate,
        status,
      },
      editingSubscription?.id
    );
    closeSubscriptionModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#090C14]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sub-modal-title"
      onClick={closeSubscriptionModal}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E6E4DD] dark:border-[#1E293B]">
          <h2
            id="sub-modal-title"
            className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {editingSubscription ? t('editSubscriptionTitle') : t('newSubscriptionTitle')}
          </h2>
          <button
            type="button"
            onClick={closeSubscriptionModal}
            aria-label={t('close')}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="sub-name"
              className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
            >
              {t('fieldSubName')}
            </label>
            <input
              id="sub-name"
              type="text"
              placeholder={t('fieldSubNamePlaceholder')}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: '' }));
              }}
              autoFocus
              className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
            />
            {errors.name && (
              <p role="alert" className="mt-1 text-xs text-[#BE123C] dark:text-[#FB7185]">
                {errors.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="sub-amount"
                className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
              >
                {t('fieldAmount')}
              </label>
              <input
                id="sub-amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amountRaw}
                onChange={(e) => {
                  setAmountRaw(e.target.value);
                  if (errors.amount) setErrors((p) => ({ ...p, amount: '' }));
                }}
                className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-base font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]"
              />
              {errors.amount && (
                <p role="alert" className="mt-1 text-xs text-[#BE123C] dark:text-[#FB7185]">
                  {errors.amount}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="sub-cycle"
                className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
              >
                {t('fieldCycle')}
              </label>
              <select
                id="sub-cycle"
                value={cycle}
                onChange={(e) => setCycle(e.target.value as BillingCycle)}
                className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value="monthly">{t('monthly')}</option>
                <option value="yearly">{t('yearly')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="sub-category"
                className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
              >
                {t('fieldCategory')}
              </label>
              <select
                id="sub-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {translateCategory(lang, cat)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sub-renewal"
                className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
              >
                {t('fieldNextRenewal')}
              </label>
              <input
                id="sub-renewal"
                type="date"
                value={nextRenewalDate}
                onChange={(e) => {
                  setNextRenewalDate(e.target.value);
                  if (errors.nextRenewalDate) setErrors((p) => ({ ...p, nextRenewalDate: '' }));
                }}
                className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
              {errors.nextRenewalDate && (
                <p role="alert" className="mt-1 text-xs text-[#BE123C] dark:text-[#FB7185]">
                  {errors.nextRenewalDate}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="sub-status"
              className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
            >
              {t('fieldStatus')}
            </label>
            <select
              id="sub-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
              className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <option value="active">{t('active')}</option>
              <option value="paused">{t('paused')}</option>
            </select>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={closeSubscriptionModal}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold cursor-pointer"
            >
              {t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
