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
  CheckSquare,
  Square,
  Tags,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type TransactionCategory,
} from '../domain/types';
import { formatDisplayDate } from '../domain/dates';
import { formatINR } from '../domain/money';
import { exportTransactionsToCsv } from '../domain/csv';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';
import { downloadTextFile } from '../utils/download';

type SortMode = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

const CAT_BADGE_COLORS: Record<string, string> = {
  Food: 'bg-orange-500/12 text-orange-700 dark:text-orange-300',
  Rent: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
  Travel: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  Shopping: 'bg-pink-500/12 text-pink-700 dark:text-pink-300',
  Bills: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
  Other: 'bg-violet-500/12 text-violet-700 dark:text-violet-300',
  Income: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  Transfer: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
};

export const TransactionsScreen: React.FC = () => {
  const {
    state,
    today,
    workspaceMode,
    scopedTransactions,
    transactionCategoryPreset,
    clearTransactionCategoryPreset,
    openQuickAdd,
    deleteTransaction,
    bulkDeleteTransactions,
    bulkUpdateTransactionCategory,
    openCsvModal,
    pushToast,
    markChecklistItem,
    t,
  } = useApp();

  const lang = state.preferences.language;

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TransactionCategory>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('date-desc');
  const [includeTransfersInCsv, setIncludeTransfersInCsv] = useState(false);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkCategory, setBulkCategory] = useState<ExpenseCategory>('Food');

  // Consume and immediately clear the one-shot category preset from Analytics/Overview drill-down
  useEffect(() => {
    if (transactionCategoryPreset) {
      setCategoryFilter(transactionCategoryPreset);
      setTypeFilter('expense');
      clearTransactionCategoryPreset();
    }
  }, [transactionCategoryPreset, clearTransactionCategoryPreset]);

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

  // Prune stale selections when filtered list changes
  useEffect(() => {
    const validIds = new Set(filtered.map((tx) => tx.id));
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set<string>();
      for (const id of prev) {
        if (validIds.has(id)) next.add(id);
      }
      return next.size === prev.size ? prev : next;
    });
  }, [filtered]);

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
    const csv = exportTransactionsToCsv(scopedTransactions, {
      excludeTransfers: !includeTransfersInCsv,
    });
    downloadTextFile(`pace-${workspaceMode}-transactions-${today}.csv`, csv, 'text/csv;charset=utf-8');
    markChecklistItem('csvOrRbac');
    pushToast({ message: t('csvExportSuccess'), tone: 'success' });
  };

  const handleExportSelectedCsv = () => {
    const selectedTxs = filtered.filter((tx) => selectedIds.has(tx.id));
    if (selectedTxs.length === 0) return;
    const csv = exportTransactionsToCsv(selectedTxs, { excludeTransfers: false });
    downloadTextFile(
      `pace-${workspaceMode}-selected-${selectedTxs.length}-${today}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    markChecklistItem('csvOrRbac');
    pushToast({ message: t('csvExportSuccess'), tone: 'success' });
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allFilteredSelected = filtered.length > 0 && selectedIds.size === filtered.length;
  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((tx) => tx.id)));
    }
  };

  const handleBulkRecategorize = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    bulkUpdateTransactionCategory(ids, bulkCategory);
    setSelectedIds(new Set());
  };

  const handleBulkDelete = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    bulkDeleteTransactions(ids);
    setSelectedIds(new Set());
  };

  const clearFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {t('transactionsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            {t('transactionsSubtitle')}
          </p>
        </div>

        <div data-tour="csv-tools" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCsvModal}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#1E293B] bg-white dark:bg-[#111623] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Upload className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
            <span>{t('importCsv')}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#1E293B] bg-white dark:bg-[#111623] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
            <span>{t('exportCsv')}</span>
          </button>
          <button
            type="button"
            onClick={() => openQuickAdd(null)}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t('addTransaction')}</span>
          </button>
        </div>
      </div>

      {/* Filter & Summary Panel */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search */}
          <div className="md:col-span-4 relative">
            <label htmlFor="tx-search" className="sr-only">
              {t('search')}
            </label>
            <Search
              className="w-4 h-4 text-[#64748B] dark:text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="tx-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B]"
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
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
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
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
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
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <option value="date-desc">{t('sortDateDesc')}</option>
              <option value="date-asc">{t('sortDateAsc')}</option>
              <option value="amount-desc">{t('sortAmountDesc')}</option>
              <option value="amount-asc">{t('sortAmountAsc')}</option>
            </select>
          </div>
        </div>

        {/* Date Range Row + Totals + CSV Transfer Option */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="tx-date-from" className="text-xs text-[#64748B] whitespace-nowrap">
                {t('dateFrom')}
              </label>
              <input
                id="tx-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-xs text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="tx-date-to" className="text-xs text-[#64748B] whitespace-nowrap">
                {t('dateTo')}
              </label>
              <input
                id="tx-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-xs text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs text-[#475569] dark:text-[#94A3B8] cursor-pointer">
              <input
                type="checkbox"
                checked={includeTransfersInCsv}
                onChange={(e) => setIncludeTransfersInCsv(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#4338CA] dark:accent-[#6366F1]"
              />
              <span>Include transfers in CSV</span>
            </label>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:bg-[#EEF2FF] dark:hover:bg-[#6366F1]/15 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t('clearFilters')}</span>
              </button>
            )}
          </div>

          {/* Inline Totals Strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
            <span className="text-[#64748B]">{t('showingCount', { count: filtered.length })}</span>
            <span className="font-mono tabular-nums text-[#047857] dark:text-[#34D399] monetary-value">
              {t('filteredIncome')}: +{formatINR(totals.income, { lang })}
            </span>
            <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
              {t('filteredExpenses')}: -{formatINR(totals.expense, { lang })}
            </span>
            <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
              {t('filteredNet')}: {formatINR(totals.net, { lang, showSign: true })}
            </span>
          </div>
        </div>
      </section>

      {/* Bulk Action Bar (appears when 1+ rows selected) */}
      {selectedIds.size > 0 && (
        <div
          role="region"
          aria-label="Bulk transaction actions"
          className="rounded-2xl bg-[#EEF2FF] dark:bg-[#171F30] border border-[#4338CA]/30 dark:border-[#6366F1]/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#3730A3] dark:text-[#A5B4FC]">
            <span>{t('bulkSelected', { count: selectedIds.size })}</span>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="text-xs underline opacity-80 hover:opacity-100 cursor-pointer"
            >
              {t('clearFilters')}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5">
              <Tags className="w-3.5 h-3.5 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
              <select
                aria-label="Bulk category"
                value={bulkCategory}
                onChange={(e) => setBulkCategory(e.target.value as ExpenseCategory)}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#232F46] text-xs font-medium"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {translateCategory(lang, c)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleBulkRecategorize}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {t('bulkRecategorize')}
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportSelectedCsv}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E6E4DD] dark:border-[#232F46] bg-white dark:bg-[#111623] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('bulkExportSelected')}</span>
            </button>

            <button
              type="button"
              onClick={handleBulkDelete}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#BE123C] hover:bg-[#9F1239] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#090C14] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('bulkDelete')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Transactions Ledger List */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
              {scopedTransactions.length === 0
                ? t('noTransactionsYet')
                : t('noMatchingTransactions')}
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium cursor-pointer"
                >
                  {t('clearFilters')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openQuickAdd(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] dark:bg-[#6366F1] text-white text-sm font-semibold cursor-pointer"
                >
                  {t('logFirstTransaction')}
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Select-all header strip */}
            <div className="px-4 sm:px-5 py-2.5 bg-[#F8F7F4] dark:bg-[#171F30]/60 border-b border-[#E6E4DD] dark:border-[#1E293B] flex items-center justify-between text-xs text-[#64748B]">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="inline-flex items-center gap-2 font-medium hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
              >
                {allFilteredSelected ? (
                  <CheckSquare className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" />
                ) : (
                  <Square className="w-4 h-4" />
                )}
                <span>{allFilteredSelected ? 'Deselect all' : `Select all (${filtered.length})`}</span>
              </button>
              <span className="hidden sm:inline">Click checkbox for bulk actions</span>
            </div>

            <ul
              data-testid="transactions-list"
              className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]"
            >
              {filtered.map((tx) => {
                const titleText = tx.note || translateCategory(lang, tx.category);
                const fromAcc = tx.accountId ? accountNameById.get(tx.accountId) : undefined;
                const toAcc = tx.transferToAccountId
                  ? accountNameById.get(tx.transferToAccountId)
                  : undefined;
                const isSelected = selectedIds.has(tx.id);

                return (
                  <li
                    key={tx.id}
                    className={`px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                      isSelected
                        ? 'bg-[#EEF2FF]/60 dark:bg-[#6366F1]/10'
                        : 'hover:bg-[#F8F7F4]/70 dark:hover:bg-[#171F30]/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleSelectOne(tx.id)}
                        aria-label={`Select ${titleText}`}
                        aria-pressed={isSelected}
                        className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#4338CA] dark:hover:text-[#818CF8] cursor-pointer"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate flex items-center gap-1.5">
                          {tx.type === 'transfer' && (
                            <ArrowLeftRight
                              className="w-3.5 h-3.5 text-[#0EA5E9] dark:text-[#38BDF8] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate">{titleText}</span>
                        </div>
                        <div className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] flex flex-wrap items-center gap-1.5">
                          <span className="font-mono tabular-nums">
                            {formatDisplayDate(tx.date, lang, 'medium')}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[11px] font-semibold ${
                              CAT_BADGE_COLORS[tx.category] ??
                              'bg-[#F2F1EC] dark:bg-[#171F30] text-[#475569] dark:text-[#94A3B8]'
                            }`}
                          >
                            {translateCategory(lang, tx.category)}
                          </span>
                          {tx.type === 'transfer' && fromAcc && toAcc ? (
                            <span className="truncate">
                              {fromAcc} → {toAcc}
                            </span>
                          ) : fromAcc ? (
                            <span>· {fromAcc}</span>
                          ) : null}
                          {tx.recurring && <span>· {t('recurring')}</span>}
                          {tx.linkedSubscriptionId && (
                            <span className="text-[#4338CA] dark:text-[#A5B4FC] font-medium">
                              · {t('linkedToSub')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      <span
                        className={`font-mono text-sm sm:text-base font-semibold tabular-nums whitespace-nowrap monetary-value ${
                          tx.type === 'income'
                            ? 'text-[#047857] dark:text-[#34D399]'
                            : tx.type === 'transfer'
                              ? 'text-[#0EA5E9] dark:text-[#38BDF8]'
                              : 'text-[#0F172A] dark:text-[#F8FAFC]'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄ ' : '-'}
                        {formatINR(tx.amountPaise, { lang })}
                      </span>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => openQuickAdd(tx)}
                          aria-label={`${t('edit')} ${titleText}`}
                          className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTransaction(tx.id)}
                          aria-label={`${t('delete')} ${titleText}`}
                          className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#BE123C] dark:hover:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
};
