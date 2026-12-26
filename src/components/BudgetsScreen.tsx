import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Pencil, ShieldAlert, SlidersHorizontal, X } from 'lucide-react';
import { EXPENSE_CATEGORIES, type BudgetsConfig, type ExpenseCategory } from '../domain/types';
import { formatMonthLabel, getMonthKey } from '../domain/dates';
import { formatINR, formatPaiseForInput, parseRupeesInput } from '../domain/money';
import {
  calculateSafeToSpend,
  evaluateBudgetForMonth,
  type BudgetEvaluation,
} from '../domain/budgets';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';

export const BudgetsScreen: React.FC = () => {
  const {
    state,
    today,
    workspaceMode,
    scopedTransactions,
    activeBudgets,
    budgetsSummary,
    updateBudgets,
    t,
  } = useApp();
  const lang = state.preferences.language;

  const [editing, setEditing] = useState(false);
  const [overallInput, setOverallInput] = useState('');
  const [catInputs, setCatInputs] = useState<Record<ExpenseCategory, string>>({
    Food: '',
    Travel: '',
    Rent: '',
    Shopping: '',
    Bills: '',
    Other: '',
  });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setOverallInput(
      activeBudgets.overallMonthlyPaise
        ? formatPaiseForInput(activeBudgets.overallMonthlyPaise)
        : ''
    );
    const nextCats = {} as Record<ExpenseCategory, string>;
    for (const cat of EXPENSE_CATEGORIES) {
      const v = activeBudgets.categories[cat];
      nextCats[cat] = v ? formatPaiseForInput(v) : '';
    }
    setCatInputs(nextCats);
    setFormError('');
  }, [activeBudgets, editing]);

  // Live "What-If" Simulation when editing budgets
  const whatIfPreview = useMemo(() => {
    if (!editing) return null;
    const parsedOverall = overallInput.trim() ? parseRupeesInput(overallInput, false) : null;
    const draftCats: Partial<Record<ExpenseCategory, number | null>> = {};
    let categorySumPaise = 0;
    for (const cat of EXPENSE_CATEGORIES) {
      const p = catInputs[cat].trim() ? parseRupeesInput(catInputs[cat], false) : null;
      draftCats[cat] = p;
      if (p) categorySumPaise += p;
    }
    const draftConfig: BudgetsConfig = {
      overallMonthlyPaise: parsedOverall,
      categories: draftCats,
    };
    const activeSubs = workspaceMode === 'personal' ? state.subscriptions : [];
    const simSafe = calculateSafeToSpend(scopedTransactions, activeSubs, draftConfig, today, today);
    const simOverall = evaluateBudgetForMonth(
      scopedTransactions,
      parsedOverall,
      getMonthKey(today),
      undefined,
      today
    );
    return {
      simSafe,
      simOverall,
      categorySumPaise,
      overallPaise: parsedOverall ?? 0,
    };
  }, [editing, overallInput, catInputs, scopedTransactions, state.subscriptions, workspaceMode, today]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    let overallMonthlyPaise: number | null = null;
    if (overallInput.trim() !== '') {
      const parsed = parseRupeesInput(overallInput, false);
      if (parsed === null) {
        setFormError(t('errPositiveAmount'));
        return;
      }
      overallMonthlyPaise = parsed;
    }

    const categories: Partial<Record<ExpenseCategory, number | null>> = {};
    for (const cat of EXPENSE_CATEGORIES) {
      const raw = catInputs[cat].trim();
      if (raw === '') {
        categories[cat] = null;
      } else {
        const parsed = parseRupeesInput(raw, false);
        if (parsed === null) {
          setFormError(`${translateCategory(lang, cat)}: ${t('errPositiveAmount')}`);
          return;
        }
        categories[cat] = parsed;
      }
    }

    const nextConfig: BudgetsConfig = { overallMonthlyPaise, categories };
    updateBudgets(nextConfig);
    setEditing(false);
  };

  const renderStatusLabel = (ev: BudgetEvaluation) => {
    if (ev.status === 'none') {
      return (
        <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
          {t('statusNoBudget')}
        </span>
      );
    }
    if (ev.status === 'exceeded') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#BE123C] dark:text-[#FB7185] px-2 py-0.5 rounded-md bg-rose-500/12">
          <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('statusExceeded')}</span>
        </span>
      );
    }
    if (ev.status === 'warning') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] px-2 py-0.5 rounded-md bg-amber-500/12">
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('statusWarning')}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] dark:text-[#34D399] px-2 py-0.5 rounded-md bg-emerald-500/12">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{t('statusOnTrack')}</span>
      </span>
    );
  };

  const renderBarColor = (ev: BudgetEvaluation) => {
    if (ev.status === 'exceeded') return 'bg-[#BE123C] dark:bg-[#FB7185]';
    if (ev.status === 'warning') return 'bg-[#B45309] dark:bg-[#FBBF24]';
    return 'bg-[#4338CA] dark:bg-[#6366F1]';
  };

  const overall = budgetsSummary.overall;
  const sliderOverallMax = Math.max(150_000, Math.round((activeBudgets.overallMonthlyPaise ?? 55_000_00) / 100) * 2);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {t('budgetsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            {t('budgetsSubtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer self-start sm:self-auto shadow-xs"
        >
          {editing ? (
            <>
              <X className="w-4 h-4" aria-hidden="true" />
              <span>{t('cancel')}</span>
            </>
          ) : (
            <>
              <Pencil className="w-4 h-4" aria-hidden="true" />
              <span>{t('editBudgetAmount')}</span>
            </>
          )}
        </button>
      </div>

      {/* Inline Budget Editor Form + Interactive "What-If" Sliders */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#4338CA]/40 dark:border-[#6366F1]/40 p-5 sm:p-6 space-y-5"
          noValidate
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
                <span>{t('whatIfTitle')}</span>
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                {t('clearBudgetHint')}
              </p>
            </div>
            {whatIfPreview && (
              <div className="flex flex-wrap items-center gap-3 px-3.5 py-2 rounded-xl bg-[#EEF2FF] dark:bg-[#171F30] border border-[#4338CA]/20 dark:border-[#6366F1]/30 text-xs">
                <div>
                  <span className="text-[#475569] dark:text-[#94A3B8]">Live Safe/day: </span>
                  <strong className="font-mono text-[#3730A3] dark:text-[#A5B4FC] monetary-value">
                    {whatIfPreview.simSafe.dailyPaise !== null
                      ? formatINR(whatIfPreview.simSafe.dailyPaise, { lang })
                      : '—'}
                  </strong>
                </div>
                <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">|</span>
                <div>
                  <span className="text-[#475569] dark:text-[#94A3B8]">Closing Carry-Over: </span>
                  <strong
                    className={`font-mono monetary-value ${
                      (whatIfPreview.simOverall.closingCarryOverPaise ?? 0) < 0
                        ? 'text-[#BE123C] dark:text-[#FB7185]'
                        : 'text-[#047857] dark:text-[#34D399]'
                    }`}
                  >
                    {whatIfPreview.simOverall.closingCarryOverPaise !== null
                      ? formatINR(whatIfPreview.simOverall.closingCarryOverPaise, {
                          lang,
                          showSign: true,
                        })
                      : '—'}
                  </strong>
                </div>
              </div>
            )}
          </div>

          {formError && (
            <div role="alert" className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
              {formError}
            </div>
          )}

          {/* Overall Budget Input + Slider */}
          <div className="max-w-md space-y-2">
            <label
              htmlFor="budget-overall-input"
              className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8]"
            >
              {t('overallMonthlyBudget')} (INR)
            </label>
            <input
              id="budget-overall-input"
              type="text"
              inputMode="decimal"
              value={overallInput}
              onChange={(e) => {
                setOverallInput(e.target.value);
                setFormError('');
              }}
              placeholder="55000"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]"
            />
            <input
              type="range"
              aria-label="Overall monthly budget slider"
              min={5000}
              max={sliderOverallMax}
              step={1000}
              value={Math.min(
                sliderOverallMax,
                Math.max(5000, Math.round((parseRupeesInput(overallInput, false) ?? 0) / 100))
              )}
              onChange={(e) => {
                setOverallInput(e.target.value);
                setFormError('');
              }}
              className="w-full accent-[#4338CA] dark:accent-[#6366F1] cursor-pointer"
            />
          </div>

          {/* Category Sliders + Numeric Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B]">
            {EXPENSE_CATEGORIES.map((cat) => {
              const currentNum = Math.round((parseRupeesInput(catInputs[cat], false) ?? 0) / 100);
              const catMax = cat === 'Rent' ? 60000 : 35000;
              return (
                <div key={cat} className="space-y-1.5">
                  <label
                    htmlFor={`budget-cat-${cat}`}
                    className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8]"
                  >
                    {translateCategory(lang, cat)} (INR)
                  </label>
                  <input
                    id={`budget-cat-${cat}`}
                    type="text"
                    inputMode="decimal"
                    value={catInputs[cat]}
                    onChange={(e) => {
                      setCatInputs((prev) => ({ ...prev, [cat]: e.target.value }));
                      setFormError('');
                    }}
                    placeholder="—"
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm tabular-nums text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                  <input
                    type="range"
                    aria-label={`${cat} budget slider`}
                    min={0}
                    max={catMax}
                    step={500}
                    value={Math.min(catMax, currentNum)}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setCatInputs((prev) => ({ ...prev, [cat]: val > 0 ? String(val) : '' }));
                      setFormError('');
                    }}
                    className="w-full accent-[#4338CA] dark:accent-[#6366F1] cursor-pointer"
                  />
                </div>
              );
            })}
          </div>

          {whatIfPreview && whatIfPreview.overallPaise > 0 && (
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8] font-mono">
              Category caps total:{' '}
              <strong className="text-[#0F172A] dark:text-[#F8FAFC]">
                {formatINR(whatIfPreview.categorySumPaise, { lang })}
              </strong>{' '}
              vs Overall cap{' '}
              <strong className="text-[#0F172A] dark:text-[#F8FAFC]">
                {formatINR(whatIfPreview.overallPaise, { lang })}
              </strong>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold cursor-pointer"
            >
              {t('saveBudgets')}
            </button>
          </div>
        </form>
      )}

      {/* Overall Monthly Budget Card */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {t('overallMonthlyBudget')}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              {formatMonthLabel(budgetsSummary.monthKey, lang)}
            </p>
          </div>
          {renderStatusLabel(overall)}
        </div>

        {overall.status === 'none' ? (
          <p className="mt-4 text-sm text-[#64748B] dark:text-[#94A3B8]">{t('noBudgetSet')}</p>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{t('monthlyBase')}</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                  {formatINR(overall.monthlyBudgetPaise ?? 0, { lang })}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {t('openingCarryOver')}
                </div>
                <div
                  className={`mt-1 font-mono text-base font-semibold tabular-nums monetary-value ${
                    overall.openingCarryOverPaise < 0
                      ? 'text-[#BE123C] dark:text-[#FB7185]'
                      : overall.openingCarryOverPaise > 0
                        ? 'text-[#047857] dark:text-[#34D399]'
                        : 'text-[#0F172A] dark:text-[#F8FAFC]'
                  }`}
                >
                  {formatINR(overall.openingCarryOverPaise, { lang, showSign: true })}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {t('availableTotal')}
                </div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                  {formatINR(overall.availableBudgetPaise ?? 0, { lang })}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {t('spentThisMonthLabel')}
                </div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                  {formatINR(overall.spentPaise, { lang })}
                </div>
              </div>
            </div>

            <div className="mt-5">
              <div className="h-2.5 w-full rounded-full bg-[#F2F1EC] dark:bg-[#171F30] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${renderBarColor(overall)}`}
                  style={{ width: `${Math.min(100, Math.max(0, overall.percentUsed ?? 0))}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                <span>{Math.round(overall.percentUsed ?? 0)}%</span>
                <span className="monetary-value">
                  {t('closingCarryOver')}:{' '}
                  <strong
                    className={
                      (overall.closingCarryOverPaise ?? 0) < 0
                        ? 'text-[#BE123C] dark:text-[#FB7185]'
                        : 'text-[#047857] dark:text-[#34D399]'
                    }
                  >
                    {formatINR(overall.closingCarryOverPaise ?? 0, { lang, showSign: true })}
                  </strong>
                </span>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Category Budgets Grid */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[#475569] dark:text-[#94A3B8]">
          {t('categoryBudgetsTitle')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXPENSE_CATEGORIES.map((cat) => {
            const ev = budgetsSummary.categories[cat];
            const pct = ev.percentUsed !== null ? Math.round(ev.percentUsed) : null;
            return (
              <div
                key={cat}
                className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {translateCategory(lang, cat)}
                  </h3>
                  {renderStatusLabel(ev)}
                </div>

                {ev.status === 'none' ? (
                  <div className="mt-3 text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center justify-between">
                    <span>{t('noBudgetSet')}</span>
                    <span className="font-mono tabular-nums monetary-value">
                      {t('spentCol')}: {formatINR(ev.spentPaise, { lang })}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="mt-3 flex items-baseline justify-between gap-2 font-mono tabular-nums monetary-value">
                      <span className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {formatINR(ev.spentPaise, { lang })}
                      </span>
                      <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        / {formatINR(ev.availableBudgetPaise ?? 0, { lang })} ({pct}%)
                      </span>
                    </div>

                    <div className="mt-2.5 h-2 w-full rounded-full bg-[#F2F1EC] dark:bg-[#171F30] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${renderBarColor(ev)}`}
                        style={{ width: `${Math.min(100, Math.max(0, ev.percentUsed ?? 0))}%` }}
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums monetary-value">
                      <span>
                        {t('monthlyBase')}: {formatINR(ev.monthlyBudgetPaise ?? 0, { lang })}
                      </span>
                      <span>
                        {t('openingCol')}:{' '}
                        <span
                          className={
                            ev.openingCarryOverPaise < 0
                              ? 'text-[#BE123C] dark:text-[#FB7185]'
                              : ev.openingCarryOverPaise > 0
                                ? 'text-[#047857] dark:text-[#34D399]'
                                : ''
                          }
                        >
                          {formatINR(ev.openingCarryOverPaise, { lang, showSign: true })}
                        </span>
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Multi-Month Overall Carry-Over Ledger */}
      {overall.history.length > 0 && (
        <section
          data-tour="carry-over-ledger"
          className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 sm:p-6"
        >
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {t('carryOverHistoryTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              {t('carryOverExplainer')}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E6E4DD] dark:border-[#1E293B] text-xs text-[#64748B] dark:text-[#94A3B8]">
                  <th className="py-2.5 pr-4 font-medium">{t('monthCol')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('openingCol')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('budgetCol')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('spentCol')}</th>
                  <th className="py-2.5 pl-3 text-right font-medium">{t('closingCol')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B] font-mono text-xs sm:text-sm tabular-nums monetary-value">
                {overall.history.map((row) => (
                  <tr
                    key={row.monthKey}
                    className="hover:bg-[#F8F7F4]/60 dark:hover:bg-[#171F30]/40 transition-colors"
                  >
                    <td className="py-3 pr-4 font-sans font-medium whitespace-nowrap text-[#0F172A] dark:text-[#F8FAFC]">
                      {formatMonthLabel(row.monthKey, lang, true)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right whitespace-nowrap ${
                        row.openingCarryOverPaise < 0
                          ? 'text-[#BE123C] dark:text-[#FB7185]'
                          : row.openingCarryOverPaise > 0
                            ? 'text-[#047857] dark:text-[#34D399]'
                            : ''
                      }`}
                    >
                      {formatINR(row.openingCarryOverPaise, { lang, showSign: true })}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap text-[#0F172A] dark:text-[#F8FAFC]">
                      {formatINR(row.monthlyBudgetPaise, { lang })}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap text-[#0F172A] dark:text-[#F8FAFC]">
                      {formatINR(row.spentPaise, { lang })}
                    </td>
                    <td
                      className={`py-3 pl-3 text-right font-semibold whitespace-nowrap ${
                        row.closingCarryOverPaise < 0
                          ? 'text-[#BE123C] dark:text-[#FB7185]'
                          : 'text-[#047857] dark:text-[#34D399]'
                      }`}
                    >
                      {formatINR(row.closingCarryOverPaise, { lang, showSign: true })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
