import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Upload,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  ArrowLeftRight,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type TransactionCategory,
} from '../domain/types';
import { formatDisplayDate } from '../domain/dates';
import { formatINR } from '../domain/money';
import { exportTransactionsToCsv } from '../domain/csv';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';
import { downloadTextFile } from '../utils/download';

type SortMode = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export const TransactionsScreen: React.FC = () => {
  const {
    state,
    today,
    workspaceMode,
    scopedTransactions,
    transactionCategoryPreset,
    navigateToTransactionsFiltered,
    openQuickAdd,
    deleteTransaction,
    openCsvModal,
    pushToast,
    t,
  } = useApp();

  const lang = state.preferences.language;

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TransactionCategory>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('date-desc');

  useEffect(() => {
    if (transactionCategoryPreset) {
      setCategoryFilter(transactionCategoryPreset);
      setTypeFilter('expense');
    }
  }, [transactionCategoryPreset]);

  const accountNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const acc of state.accounts) {
      map.set(acc.id, acc.name);
    }
    return map;
  }, [state.accounts]);

  const hasActiveFilters =
    search.trim() !== '' ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    dateFrom !== '' ||
    dateTo !== '';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedTransactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (dateFrom && tx.date < dateFrom) return false;
        if (dateTo && tx.date > dateTo) return false;
        if (q) {
          const catLabel = translateCategory(lang, tx.category).toLowerCase();
          const accLabel = (tx.accountId ? accountNameById.get(tx.accountId) : '')?.toLowerCase() ?? '';
          const match =
            tx.note.toLowerCase().includes(q) ||
            tx.category.toLowerCase().includes(q) ||
            catLabel.includes(q) ||
            accLabel.includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortMode) {
          case 'date-asc':
            return a.date.localeCompare(b.date);
          case 'amount-desc':
            return b.amountPaise - a.amountPaise;
          case 'amount-asc':
            return a.amountPaise - b.amountPaise;
          case 'date-desc':
          default:
            return b.date.localeCompare(a.date);
        }
      });
  }, [scopedTransactions, search, typeFilter, categoryFilter, dateFrom, dateTo, sortMode, lang, accountNameById]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.type === 'transfer') continue;
      if (tx.type === 'income') income += tx.amountPaise;
      else expense += tx.amountPaise;
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  const handleExportCsv = () => {
    const csv = exportTransactionsToCsv(scopedTransactions);
    downloadTextFile(`pace-${workspaceMode}-transactions-${today}.csv`, csv, 'text/csv;charset=utf-8');
    pushToast({ message: t('csvExportSuccess'), tone: 'success' });
  };

  const clearFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setDateFrom('');
    setDateTo('');
    if (transactionCategoryPreset) {
      navigateToTransactionsFiltered(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {t('transactionsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
            {t('transactionsSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCsvModal}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] bg-white dark:bg-[#15181E] hover:bg-[#EEF1F5] dark:hover:bg-[#1D222C] text-xs sm:text-sm font-medium flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{t('importCsv')}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] bg-white dark:bg-[#15181E] hover:bg-[#EEF1F5] dark:hover:bg-[#1D222C] text-xs sm:text-sm font-medium flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{t('exportCsv')}</span>
          </button>
          <button
            type="button"
            onClick={() => openQuickAdd(null)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t('addTransaction')}</span>
          </button>
        </div>
      </div>

      {/* Filter & Summary Panel */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search */}
          <div className="md:col-span-4 relative">
            <label htmlFor="tx-search" className="sr-only">
              {t('search')}
            </label>
            <Search
              className="w-4 h-4 text-[#6B7280] dark:text-[#848E9F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="tx-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
            />
          </div>

          {/* Type filter */}
          <div className="md:col-span-2">
            <label htmlFor="tx-filter-type" className="sr-only">
              {t('filterType')}
            </label>
            <select
              id="tx-filter-type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | 'expense' | 'income' | 'transfer')}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
            >
              <option value="all">{t('filterType')}: {t('all')}</option>
              <option value="expense">{t('expense')}</option>
              <option value="income">{t('income')}</option>
              <option value="transfer">{t('transfer')}</option>
            </select>
          </div>

          {/* Category filter */}
          <div className="md:col-span-3">
            <label htmlFor="tx-filter-cat" className="sr-only">
              {t('filterCategory')}
            </label>
            <select
              id="tx-filter-cat"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | TransactionCategory)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
            >
              <option value="all">{t('filterCategory')}: {t('all')}</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {translateCategory(lang, cat)}
                </option>
              ))}
              <option value="Income">{translateCategory(lang, 'Income')}</option>
              <option value="Transfer">{translateCategory(lang, 'Transfer')}</option>
            </select>
          </div>

          {/* Sort */}
          <div className="md:col-span-3">
            <label htmlFor="tx-sort" className="sr-only">
              {t('sortBy')}
            </label>
            <select
              id="tx-sort"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
            >
              <option value="date-desc">{t('sortDateDesc')}</option>
              <option value="date-asc">{t('sortDateAsc')}</option>
              <option value="amount-desc">{t('sortAmountDesc')}</option>
              <option value="amount-asc">{t('sortAmountAsc')}</option>
            </select>
          </div>
        </div>

        {/* Date Range Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E4E7EC] dark:border-[#252A34]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="tx-date-from" className="text-xs text-[#6B7280] dark:text-[#848E9F] whitespace-nowrap">
                {t('dateFrom')}
              </label>
              <input
                id="tx-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="tx-date-to" className="text-xs text-[#6B7280] dark:text-[#848E9F] whitespace-nowrap">
                {t('dateTo')}
              </label>
              <input
                id="tx-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-xs"
              />
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] hover:text-[#10141B] dark:hover:text-[#F3F5F8] flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t('clearFilters')}</span>
              </button>
            )}
          </div>

          {/* Inline Totals Strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
            <span className="text-[#6B7280] dark:text-[#848E9F]">
              {t('showingCount', { count: filtered.length })}
            </span>
            <span className="font-mono tabular-nums text-[#0A875D] dark:text-[#2EE6A6]">
              {t('filteredIncome')}: +{formatINR(totals.income, { lang })}
            </span>
            <span className="font-mono tabular-nums">
              {t('filteredExpenses')}: -{formatINR(totals.expense, { lang })}
            </span>
            <span className="font-mono font-semibold tabular-nums">
              {t('filteredNet')}: {formatINR(totals.net, { lang, showSign: true })}
            </span>
          </div>
        </div>
      </section>

      {/* Transactions Ledger List */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm text-[#4B5563] dark:text-[#9AA3B2]">
              {scopedTransactions.length === 0
                ? t('noTransactionsYet')
                : t('noMatchingTransactions')}
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] text-sm font-medium cursor-pointer"
                >
                  {t('clearFilters')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openQuickAdd(null)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-sm font-semibold cursor-pointer"
                >
                  {t('logFirstTransaction')}
                </button>
              )}
            </div>
          </div>
        ) : (
          <ul
            data-testid="transactions-list"
            className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]"
          >
            {filtered.map((tx) => {
              const titleText = tx.note || translateCategory(lang, tx.category);
              const fromAcc = tx.accountId ? accountNameById.get(tx.accountId) : undefined;
              const toAcc = tx.transferToAccountId
                ? accountNameById.get(tx.transferToAccountId)
                : undefined;

              return (
                <li
                  key={tx.id}
                  className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F6F7F9]/70 dark:hover:bg-[#1A1E26]/60 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[#10141B] dark:text-[#F3F5F8] truncate inline-flex items-center gap-1.5">
                      {tx.type === 'transfer' && (
                        <ArrowLeftRight className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">{titleText}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#6B7280] dark:text-[#848E9F] flex flex-wrap items-center gap-1.5">
                      <span className="font-mono tabular-nums">
                        {formatDisplayDate(tx.date, lang, 'medium')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{translateCategory(lang, tx.category)}</span>
                      {tx.type === 'transfer' && fromAcc && toAcc ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {fromAcc} → {toAcc}
                          </span>
                        </>
                      ) : fromAcc ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{fromAcc}</span>
                        </>
                      ) : null}
                      {tx.recurring && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{t('recurring')}</span>
                        </>
                      )}
                      {tx.linkedSubscriptionId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#0A875D] dark:text-[#2EE6A6]">
                            {t('linkedToSub')}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <span
                      className={`font-mono text-sm sm:text-base font-semibold tabular-nums whitespace-nowrap ${
                        tx.type === 'income'
                          ? 'text-[#0A875D] dark:text-[#2EE6A6]'
                          : tx.type === 'transfer'
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-[#10141B] dark:text-[#F3F5F8]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄ ' : '-'}
                      {formatINR(tx.amountPaise, { lang })}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openQuickAdd(tx)}
                        aria-label={`${t('edit')} ${titleText}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#10141B] dark:text-[#9AA3B2] dark:hover:text-[#F3F5F8] hover:bg-[#EEF1F5] dark:hover:bg-[#232833] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        aria-label={`${t('delete')} ${titleText}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#6B7280] hover:text-rose-600 dark:text-[#9AA3B2] dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
