import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Pencil, ShieldAlert, X } from 'lucide-react';
import { EXPENSE_CATEGORIES, type BudgetsConfig, type ExpenseCategory } from '../domain/types';
import { formatMonthLabel } from '../domain/dates';
import { formatINR, formatPaiseForInput, parseRupeesInput } from '../domain/money';
import type { BudgetEvaluation } from '../domain/budgets';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';

export const BudgetsScreen: React.FC = () => {
  const { state, activeBudgets, budgetsSummary, updateBudgets, t } = useApp();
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
        <span className="text-xs font-medium text-[#6B7280] dark:text-[#848E9F]">
          {t('statusNoBudget')}
        </span>
      );
    }
    if (ev.status === 'exceeded') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
          <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('statusExceeded')}</span>
        </span>
      );
    }
    if (ev.status === 'warning') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('statusWarning')}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6]">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{t('statusOnTrack')}</span>
      </span>
    );
  };

  const renderBarColor = (ev: BudgetEvaluation) => {
    if (ev.status === 'exceeded') return 'bg-rose-600 dark:bg-rose-400';
    if (ev.status === 'warning') return 'bg-amber-500 dark:bg-amber-400';
    return 'bg-[#0A875D] dark:bg-[#2EE6A6]';
  };

  const overall = budgetsSummary.overall;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {t('budgetsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
            {t('budgetsSubtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer self-start sm:self-auto"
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

      {/* Inline Budget Editor Form */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#0A875D]/40 dark:border-[#2EE6A6]/40 p-5 sm:p-6 space-y-5"
          noValidate
        >
          <div>
            <h2 className="text-base font-semibold">{t('editBudgetAmount')}</h2>
            <p className="text-xs text-[#6B7280] dark:text-[#848E9F] mt-0.5">
              {t('clearBudgetHint')}
            </p>
          </div>

          {formError && (
            <div role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </div>
          )}

          <div className="max-w-xs">
            <label
              htmlFor="budget-overall-input"
              className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5"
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
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm font-semibold tabular-nums"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-[#E4E7EC] dark:border-[#252A34]">
            {EXPENSE_CATEGORIES.map((cat) => (
              <div key={cat}>
                <label
                  htmlFor={`budget-cat-${cat}`}
                  className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5"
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
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm tabular-nums"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] text-sm font-medium cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-sm font-semibold cursor-pointer"
            >
              {t('saveBudgets')}
            </button>
          </div>
        </form>
      )}

      {/* Overall Monthly Budget Card */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">{t('overallMonthlyBudget')}</h2>
            <p className="text-xs text-[#6B7280] dark:text-[#848E9F] mt-0.5">
              {formatMonthLabel(budgetsSummary.monthKey, lang)}
            </p>
          </div>
          {renderStatusLabel(overall)}
        </div>

        {overall.status === 'none' ? (
          <p className="mt-4 text-sm text-[#6B7280] dark:text-[#848E9F]">
            {t('noBudgetSet')}
          </p>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                  {t('monthlyBase')}
                </div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums">
                  {formatINR(overall.monthlyBudgetPaise ?? 0, { lang })}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                  {t('openingCarryOver')}
                </div>
                <div
                  className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                    overall.openingCarryOverPaise < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : overall.openingCarryOverPaise > 0
                        ? 'text-[#0A875D] dark:text-[#2EE6A6]'
                        : ''
                  }`}
                >
                  {formatINR(overall.openingCarryOverPaise, { lang, showSign: true })}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                  {t('availableTotal')}
                </div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums">
                  {formatINR(overall.availableBudgetPaise ?? 0, { lang })}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                  {t('spentThisMonthLabel')}
                </div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums">
                  {formatINR(overall.spentPaise, { lang })}
                </div>
              </div>
            </div>

            <div className="mt-5">
              <div className="h-2.5 w-full rounded-full bg-[#EEF1F5] dark:bg-[#232833] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${renderBarColor(overall)}`}
                  style={{ width: `${Math.min(100, Math.max(0, overall.percentUsed ?? 0))}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs font-mono text-[#6B7280] dark:text-[#848E9F] tabular-nums">
                <span>{Math.round(overall.percentUsed ?? 0)}%</span>
                <span>
                  {t('closingCarryOver')}:{' '}
                  <strong
                    className={
                      (overall.closingCarryOverPaise ?? 0) < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-[#0A875D] dark:text-[#2EE6A6]'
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
        <h2 className="text-sm font-semibold text-[#4B5563] dark:text-[#9AA3B2]">
          {t('categoryBudgetsTitle')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXPENSE_CATEGORIES.map((cat) => {
            const ev = budgetsSummary.categories[cat];
            const pct = ev.percentUsed !== null ? Math.round(ev.percentUsed) : null;
            return (
              <div
                key={cat}
                className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold">{translateCategory(lang, cat)}</h3>
                  {renderStatusLabel(ev)}
                </div>

                {ev.status === 'none' ? (
                  <div className="mt-3 text-xs text-[#6B7280] dark:text-[#848E9F] flex items-center justify-between">
                    <span>{t('noBudgetSet')}</span>
                    <span className="font-mono tabular-nums">
                      {t('spentCol')}: {formatINR(ev.spentPaise, { lang })}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="mt-3 flex items-baseline justify-between gap-2 font-mono tabular-nums">
                      <span className="text-lg font-bold">
                        {formatINR(ev.spentPaise, { lang })}
                      </span>
                      <span className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                        / {formatINR(ev.availableBudgetPaise ?? 0, { lang })} ({pct}%)
                      </span>
                    </div>

                    <div className="mt-2.5 h-2 w-full rounded-full bg-[#EEF1F5] dark:bg-[#232833] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${renderBarColor(ev)}`}
                        style={{ width: `${Math.min(100, Math.max(0, ev.percentUsed ?? 0))}%` }}
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-[#848E9F] font-mono tabular-nums">
                      <span>
                        {t('monthlyBase')}: {formatINR(ev.monthlyBudgetPaise ?? 0, { lang })}
                      </span>
                      <span>
                        {t('openingCol')}:{' '}
                        <span
                          className={
                            ev.openingCarryOverPaise < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : ev.openingCarryOverPaise > 0
                                ? 'text-[#0A875D] dark:text-[#2EE6A6]'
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
        <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold">{t('carryOverHistoryTitle')}</h2>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#848E9F]">
              {t('carryOverExplainer')}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4E7EC] dark:border-[#252A34] text-xs text-[#6B7280] dark:text-[#848E9F]">
                  <th className="py-2.5 pr-4 font-medium">{t('monthCol')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('openingCol')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('budgetCol')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('spentCol')}</th>
                  <th className="py-2.5 pl-3 text-right font-medium">{t('closingCol')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC] dark:divide-[#252A34] font-mono text-xs sm:text-sm tabular-nums">
                {overall.history.map((row) => (
                  <tr key={row.monthKey}>
                    <td className="py-3 pr-4 font-sans font-medium whitespace-nowrap">
                      {formatMonthLabel(row.monthKey, lang, true)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right whitespace-nowrap ${
                        row.openingCarryOverPaise < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : row.openingCarryOverPaise > 0
                            ? 'text-[#0A875D] dark:text-[#2EE6A6]'
                            : ''
                      }`}
                    >
                      {formatINR(row.openingCarryOverPaise, { lang, showSign: true })}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {formatINR(row.monthlyBudgetPaise, { lang })}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {formatINR(row.spentPaise, { lang })}
                    </td>
                    <td
                      className={`py-3 pl-3 text-right font-semibold whitespace-nowrap ${
                        row.closingCarryOverPaise < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-[#0A875D] dark:text-[#2EE6A6]'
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
