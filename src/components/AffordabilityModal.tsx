import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '../domain/types';
import { formatINR, parseRupeesInput } from '../domain/money';
import { simulatePurchaseAffordability } from '../domain/smartParser';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';

const QUICK_AMOUNTS = [1500, 4500, 12000, 25000];

export const AffordabilityModal: React.FC = () => {
  const {
    state,
    today,
    workspaceMode,
    scopedTransactions,
    activeBudgets,
    affordabilityOpen,
    closeAffordability,
    openQuickAdd,
  } = useApp();

  const lang = state.preferences.language;
  const [amountRaw, setAmountRaw] = useState('4500');
  const [category, setCategory] = useState<ExpenseCategory>('Shopping');

  useEffect(() => {
    if (!affordabilityOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAffordability();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [affordabilityOpen, closeAffordability]);

  const parsedPaise = useMemo(() => {
    const p = parseRupeesInput(amountRaw, false);
    return p !== null && p > 0 ? p : null;
  }, [amountRaw]);

  const activeSubs = useMemo(
    () => (workspaceMode === 'personal' ? state.subscriptions : []),
    [workspaceMode, state.subscriptions]
  );

  const sim = useMemo(() => {
    if (parsedPaise === null) return null;
    return simulatePurchaseAffordability({
      amountPaise: parsedPaise,
      category,
      transactions: scopedTransactions,
      subscriptions: activeSubs,
      budgets: activeBudgets,
      today,
    });
  }, [parsedPaise, category, scopedTransactions, activeSubs, activeBudgets, today]);

  if (!affordabilityOpen) return null;

  const verdictStyles =
    sim?.verdict === 'risk'
      ? {
          box: 'border-rose-500/35 bg-rose-50/80 dark:bg-rose-950/25 text-[#BE123C] dark:text-[#FB7185]',
          badge: 'bg-[#BE123C] text-white',
          label: 'High Overspend Risk',
          Icon: ShieldAlert,
        }
      : sim?.verdict === 'caution'
        ? {
            box: 'border-amber-500/35 bg-amber-50/80 dark:bg-amber-950/25 text-[#B45309] dark:text-[#FBBF24]',
            badge: 'bg-[#B45309] text-white',
            label: 'Proceed With Caution',
            Icon: AlertTriangle,
          }
        : {
            box: 'border-emerald-500/35 bg-emerald-50/80 dark:bg-emerald-950/25 text-[#047857] dark:text-[#34D399]',
            badge: 'bg-[#047857] text-white',
            label: 'Safe to Buy',
            Icon: CheckCircle2,
          };

  const VerdictIcon = verdictStyles.Icon;

  const handleLogAnyway = () => {
    if (!parsedPaise) return;
    closeAffordability();
    openQuickAdd(null, {
      amountPaise: parsedPaise,
      category,
      type: 'expense',
      date: today,
      note: `Planned ${category} purchase`,
      recurring: false,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C14]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="affordability-modal-title"
      onClick={closeAffordability}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E6E4DD] bg-white shadow-2xl dark:border-[#1E293B] dark:bg-[#111623]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6E4DD] px-6 py-4 dark:border-[#1E293B]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA] dark:bg-[#6366F1]/20 dark:text-[#A5B4FC]">
              <Calculator className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="affordability-modal-title"
                className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
              >
                Can I Afford This?
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Pre-purchase impact simulator — tests budget caps, renewals &amp; carry-over
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAffordability}
            aria-label="Close affordability simulator"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F2F1EC] dark:text-[#94A3B8] dark:hover:bg-[#171F30] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="sim-amount"
                className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1.5"
              >
                Planned Purchase Amount (INR)
              </label>
              <input
                id="sim-amount"
                type="text"
                inputMode="decimal"
                value={amountRaw}
                onChange={(e) => setAmountRaw(e.target.value)}
                placeholder="4500"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-base font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountRaw(String(amt))}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold border transition cursor-pointer ${
                      amountRaw === String(amt)
                        ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] dark:border-[#6366F1] dark:bg-[#6366F1]/20 dark:text-[#A5B4FC]'
                        : 'border-[#E6E4DD] dark:border-[#232F46] text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30]'
                    }`}
                  >
                    ₹{amt.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="sim-category"
                className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1.5"
              >
                Spending Category
              </label>
              <select
                id="sim-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {translateCategory(lang, c)}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                Evaluated as of <span className="font-mono">{today}</span> ({workspaceMode}).
              </p>
            </div>
          </div>

          {!sim ? (
            <div className="rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] p-6 text-center text-sm text-[#64748B]">
              Enter a positive rupee amount to simulate its impact on your month.
            </div>
          ) : (
            <>
              {/* Verdict Banner */}
              <div className={`rounded-2xl border p-4 flex items-start gap-3 ${verdictStyles.box}`}>
                <VerdictIcon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider ${verdictStyles.badge}`}>
                      {verdictStyles.label}
                    </span>
                    <span className="font-mono text-xs font-semibold monetary-value">
                      {formatINR(sim.amountPaise, { lang })} in {translateCategory(lang, sim.category)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs sm:text-sm leading-relaxed font-medium">
                    {sim.explanation}
                  </p>
                </div>
              </div>

              {/* Before vs After Impact Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] p-4">
                  <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    Safe-to-Spend / Day
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 font-mono text-sm sm:text-base font-bold tabular-nums monetary-value">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">
                      {sim.beforeSafeDailyPaise !== null
                        ? formatINR(sim.beforeSafeDailyPaise, { lang })
                        : '—'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" />
                    <span
                      className={
                        sim.afterSafeDailyPaise !== null && sim.afterSafeDailyPaise <= 0
                          ? 'text-[#BE123C] dark:text-[#FB7185]'
                          : 'text-[#0F172A] dark:text-[#F8FAFC]'
                      }
                    >
                      {sim.afterSafeDailyPaise !== null
                        ? formatINR(sim.afterSafeDailyPaise, { lang })
                        : '—'}
                    </span>
                  </div>
                  {sim.afterCautiousDailyPaise !== null && (
                    <div className="mt-1 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] monetary-value">
                      Cautious / day: {formatINR(sim.afterCautiousDailyPaise, { lang })}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] p-4">
                  <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    {translateCategory(lang, sim.category)} Budget Usage
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 font-mono text-sm sm:text-base font-bold tabular-nums">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">
                      {sim.categoryBeforePct !== null ? `${sim.categoryBeforePct}%` : 'No cap'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" />
                    <span
                      className={
                        sim.categoryStatusAfter === 'exceeded'
                          ? 'text-[#BE123C] dark:text-[#FB7185]'
                          : sim.categoryStatusAfter === 'warning'
                            ? 'text-[#B45309] dark:text-[#FBBF24]'
                            : 'text-[#047857] dark:text-[#34D399]'
                      }
                    >
                      {sim.categoryAfterPct !== null ? `${sim.categoryAfterPct}%` : 'Uncapped'}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    Status: <span className="capitalize font-semibold">{sim.categoryStatusAfter}</span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] p-4">
                  <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    Projected Month-End Spend
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 font-mono text-sm sm:text-base font-bold tabular-nums monetary-value">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">
                      {formatINR(sim.forecastBeforePaise, { lang })}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" />
                    <span className="text-[#0F172A] dark:text-[#F8FAFC]">
                      {formatINR(sim.forecastAfterPaise, { lang })}
                    </span>
                  </div>
                  {sim.availableOverallBudgetPaise !== null && (
                    <div className="mt-1 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] monetary-value">
                      Available cap: {formatINR(sim.availableOverallBudgetPaise, { lang })}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] p-4">
                  <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    Next-Month Carry-Over Impact
                  </div>
                  <div className="mt-1.5 font-mono text-sm sm:text-base font-bold tabular-nums text-[#BE123C] dark:text-[#FB7185] monetary-value">
                    {formatINR(sim.nextMonthCarryOverDeltaPaise, { lang, showSign: true })}
                  </div>
                  <div className="mt-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    Direct reduction in closing surplus
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E6E4DD] dark:border-[#1E293B]">
            <button
              type="button"
              onClick={closeAffordability}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={!parsedPaise}
              onClick={handleLogAnyway}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-45"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Log Anyway in Quick-Add</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
