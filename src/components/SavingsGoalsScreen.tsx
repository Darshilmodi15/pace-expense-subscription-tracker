import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Pencil, Plus, Target, Trash2, X } from 'lucide-react';
import type { SavingsGoal } from '../domain/types';
import { formatINR, formatPaiseForInput, parseRupeesInput } from '../domain/money';
import { formatDisplayDate, isValidDateString } from '../domain/dates';
import { checkEntitlement, PLAN_DEFINITIONS } from '../domain/entitlements';
import { useApp } from '../contexts/AppContext';
import { ConfirmDialog } from './ConfirmDialog';

export const SavingsGoalsScreen: React.FC = () => {
  const {
    state,
    today,
    goalsSummary,
    saveGoal,
    deleteGoal,
    addGoalContribution,
    setPlanPreview,
    t,
  } = useApp();

  const lang = state.preferences.language;
  const plan = PLAN_DEFINITIONS[state.planId];
  const unlimitedGoals = checkEntitlement(state.planId, 'unlimited_goals');
  const atLimit = !unlimitedGoals.allowed && state.savingsGoals.length >= plan.maxGoals;

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetRaw, setTargetRaw] = useState('');
  const [monthlyRaw, setMonthlyRaw] = useState('');
  const [targetDate, setTargetDate] = useState(today);
  const [goalError, setGoalError] = useState<string | null>(null);

  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [contribDirection, setContribDirection] = useState<'deposit' | 'withdraw'>('deposit');
  const [contribAmountRaw, setContribAmountRaw] = useState('');
  const [contribNote, setContribNote] = useState('');
  const [contribError, setContribError] = useState<string | null>(null);

  const [confirmDeleteGoal, setConfirmDeleteGoal] = useState<SavingsGoal | null>(null);

  useEffect(() => {
    if (!goalModalOpen && !contribGoal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setGoalModalOpen(false);
        setContribGoal(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goalModalOpen, contribGoal]);

  const openNewGoal = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setTargetRaw('');
    setMonthlyRaw('');
    setTargetDate(today);
    setGoalError(null);
    setGoalModalOpen(true);
  };

  const openEditGoal = (goal: SavingsGoal) => {
    setEditing(goal);
    setName(goal.name);
    setDescription(goal.description);
    setTargetRaw(formatPaiseForInput(goal.targetAmountPaise));
    setMonthlyRaw(
      goal.monthlyCommitmentPaise ? formatPaiseForInput(goal.monthlyCommitmentPaise) : ''
    );
    setTargetDate(goal.targetDate);
    setGoalError(null);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setGoalError('Enter a goal name.');
      return;
    }
    const targetAmountPaise = parseRupeesInput(targetRaw, false);
    if (!targetAmountPaise || targetAmountPaise <= 0) {
      setGoalError('Enter a positive target amount.');
      return;
    }
    if (!isValidDateString(targetDate)) {
      setGoalError(t('errValidDate'));
      return;
    }
    let monthlyCommitmentPaise = 0;
    if (monthlyRaw.trim()) {
      const parsedMonthly = parseRupeesInput(monthlyRaw, true);
      if (parsedMonthly === null) {
        setGoalError('Enter a valid monthly commitment amount.');
        return;
      }
      monthlyCommitmentPaise = parsedMonthly;
    }

    saveGoal(
      {
        name: name.trim(),
        description: description.trim(),
        targetAmountPaise,
        targetDate,
        monthlyCommitmentPaise,
      },
      editing?.id
    );
    setGoalModalOpen(false);
  };

  const handleContribSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    const paise = parseRupeesInput(contribAmountRaw, false);
    if (!paise || paise <= 0) {
      setContribError(t('errPositiveAmount'));
      return;
    }
    addGoalContribution(
      contribGoal.id,
      contribDirection === 'deposit' ? paise : -paise,
      today,
      contribNote
    );
    setContribGoal(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {t('goalsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            {t('goalsSubtitle')}
          </p>
        </div>
        <button
          type="button"
          disabled={atLimit}
          onClick={openNewGoal}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>{t('newGoal')}</span>
        </button>
      </div>

      {atLimit && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 p-4 text-xs text-[#B45309] dark:text-[#FBBF24]">
          <span>
            Free tier preview supports up to {plan.maxGoals} savings goals. Switch to Personal Pro
            for unlimited goals.
          </span>
          <button
            type="button"
            onClick={() => setPlanPreview('personal_pro')}
            className="whitespace-nowrap rounded-lg bg-[#4338CA] px-3 py-1.5 font-semibold text-white cursor-pointer"
          >
            Preview Personal Pro
          </button>
        </div>
      )}

      {/* Overall Goals Summary */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total Saved Across Goals</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#047857] dark:text-[#34D399] monetary-value">
            {formatINR(goalsSummary.totalSavedPaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Combined Target</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
            {formatINR(goalsSummary.totalTargetPaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Overall Progress</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#4338CA] dark:text-[#A5B4FC]">
            {goalsSummary.overallProgressPercent}%
          </div>
        </div>
      </section>

      {/* Goal Cards */}
      {goalsSummary.evaluations.length === 0 ? (
        <div className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-12 text-center">
          <Target className="mx-auto h-8 w-8 text-[#94A3B8]" />
          <p className="mt-3 text-sm text-[#475569] dark:text-[#94A3B8]">
            No savings goals created yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {goalsSummary.evaluations.map((ev) => {
            const statusText =
              ev.status === 'completed'
                ? 'Goal Achieved'
                : ev.status === 'on_track'
                  ? 'On Track'
                  : ev.status === 'behind'
                    ? 'Behind Schedule'
                    : 'No Monthly Plan';
            const statusColor =
              ev.status === 'completed' || ev.status === 'on_track'
                ? 'text-[#047857] dark:text-[#34D399]'
                : ev.status === 'behind'
                  ? 'text-[#B45309] dark:text-[#FBBF24]'
                  : 'text-[#64748B] dark:text-[#94A3B8]';

            return (
              <div
                key={ev.goal.id}
                className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {ev.goal.name}
                      </h2>
                      {ev.goal.description && (
                        <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                          {ev.goal.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`text-xs font-semibold mr-1 ${statusColor}`}>
                        {statusText}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditGoal(ev.goal)}
                        aria-label={`${t('edit')} ${ev.goal.name}`}
                        className="h-8 w-8 flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F2F1EC] hover:text-[#0F172A] dark:hover:bg-[#171F30] cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteGoal(ev.goal)}
                        aria-label={`${t('delete')} ${ev.goal.name}`}
                        className="h-8 w-8 flex items-center justify-center rounded-lg text-[#64748B] hover:bg-rose-50 hover:text-[#BE123C] dark:hover:bg-rose-950/30 dark:hover:text-[#FB7185] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between gap-2 monetary-value">
                    <span className="font-mono text-2xl font-bold tabular-nums text-[#4338CA] dark:text-[#A5B4FC]">
                      {formatINR(ev.savedPaise, { lang })}
                    </span>
                    <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                      of {formatINR(ev.goal.targetAmountPaise, { lang })} ({ev.progressPercent}%)
                    </span>
                  </div>

                  <div className="mt-2 h-2.5 w-full rounded-full bg-[#F2F1EC] dark:bg-[#171F30] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        ev.status === 'behind'
                          ? 'bg-[#B45309] dark:bg-[#FBBF24]'
                          : 'bg-[#4338CA] dark:bg-[#6366F1]'
                      }`}
                      style={{ width: `${Math.max(3, ev.progressPercent)}%` }}
                    />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <div>
                      Target Date:{' '}
                      <span className="font-mono font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                        {formatDisplayDate(ev.goal.targetDate, lang, 'medium')}
                      </span>
                    </div>
                    <div>
                      Est. Completion:{' '}
                      <span className="font-mono font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                        {ev.estimatedCompletionDate
                          ? formatDisplayDate(ev.estimatedCompletionDate, lang, 'medium')
                          : 'Set monthly plan'}
                      </span>
                    </div>
                  </div>

                  {/* Recent Contributions */}
                  {ev.goal.contributions.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B] space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Recent Activity
                      </div>
                      {ev.goal.contributions.slice(0, 3).map((c) => (
                        <div key={c.id} className="flex items-center justify-between text-xs">
                          <span className="truncate text-[#475569] dark:text-[#94A3B8]">
                            {c.date} · {c.note}
                          </span>
                          <span
                            className={`font-mono font-semibold tabular-nums monetary-value ${
                              c.amountPaise >= 0
                                ? 'text-[#047857] dark:text-[#34D399]'
                                : 'text-[#BE123C] dark:text-[#FB7185]'
                            }`}
                          >
                            {formatINR(c.amountPaise, { lang, showSign: true })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B]">
                  <button
                    type="button"
                    onClick={() => {
                      setContribGoal(ev.goal);
                      setContribDirection('deposit');
                      setContribAmountRaw('');
                      setContribNote('');
                      setContribError(null);
                    }}
                    className="flex-1 min-h-[38px] rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    <span>{t('addContribution')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContribGoal(ev.goal);
                      setContribDirection('withdraw');
                      setContribAmountRaw('');
                      setContribNote('');
                      setContribError(null);
                    }}
                    className="min-h-[38px] px-3.5 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5 hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] cursor-pointer"
                  >
                    <ArrowDownLeft className="h-3.5 w-3.5" />
                    <span>Withdraw</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      {goalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C14]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setGoalModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E6E4DD] dark:border-[#1E293B]">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {editing ? 'Edit Savings Goal' : 'Create Savings Goal'}
              </h2>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                aria-label={t('close')}
                className="p-1.5 rounded-lg text-[#64748B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveGoal} className="mt-4 space-y-3.5" noValidate>
              <div>
                <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                  Goal Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setGoalError(null);
                  }}
                  placeholder="e.g., Home Down Payment"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional milestone description"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                    Target Amount (INR)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={targetRaw}
                    onChange={(e) => {
                      setTargetRaw(e.target.value);
                      setGoalError(null);
                    }}
                    placeholder="250000"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                    Monthly Plan (INR)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={monthlyRaw}
                    onChange={(e) => {
                      setMonthlyRaw(e.target.value);
                      setGoalError(null);
                    }}
                    placeholder="15000"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                  Target Date
                </label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => {
                    setTargetDate(e.target.value);
                    setGoalError(null);
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              {goalError && (
                <p role="alert" className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
                  {goalError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGoalModalOpen(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold cursor-pointer"
                >
                  Save Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contribution / Withdrawal Modal */}
      {contribGoal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C14]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setContribGoal(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {contribDirection === 'deposit' ? t('addContribution') : 'Record Withdrawal'}
            </h2>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">{contribGoal.name}</p>
            <form onSubmit={handleContribSubmit} className="mt-4 space-y-3.5" noValidate>
              <div>
                <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                  Amount (INR)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={contribAmountRaw}
                  onChange={(e) => {
                    setContribAmountRaw(e.target.value);
                    setContribError(null);
                  }}
                  placeholder="10000"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                  Note
                </label>
                <input
                  type="text"
                  value={contribNote}
                  onChange={(e) => setContribNote(e.target.value)}
                  placeholder="e.g., Monthly transfer"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              {contribError && (
                <p role="alert" className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
                  {contribError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setContribGoal(null)}
                  className="min-h-[40px] px-4 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold cursor-pointer"
                >
                  {t('confirm')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteGoal !== null}
        title="Delete Savings Goal?"
        body={`Remove "${confirmDeleteGoal?.name ?? ''}" and its contribution log?`}
        confirmLabel={t('delete')}
        destructive
        onCancel={() => setConfirmDeleteGoal(null)}
        onConfirm={() => {
          if (confirmDeleteGoal) deleteGoal(confirmDeleteGoal.id);
          setConfirmDeleteGoal(null);
        }}
      />
    </div>
  );
};
