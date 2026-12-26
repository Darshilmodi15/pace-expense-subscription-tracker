import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus, Target, Trash2, X } from 'lucide-react';
import type { SavingsGoal } from '../domain/types';
import { formatINR, parseRupeesInput } from '../domain/money';
import { formatDisplayDate } from '../domain/dates';
import { checkEntitlement, PLAN_DEFINITIONS } from '../domain/entitlements';
import { useApp } from '../contexts/AppContext';

export const SavingsGoalsScreen: React.FC = () => {
  const {
    state,
    today,
    goalsSummary,
    saveGoal,
    deleteGoal,
    addGoalContribution,
    setPlanPreview,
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

  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [contribDirection, setContribDirection] = useState<'deposit' | 'withdraw'>('deposit');
  const [contribAmountRaw, setContribAmountRaw] = useState('');
  const [contribNote, setContribNote] = useState('');

  const openNewGoal = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setTargetRaw('');
    setMonthlyRaw('');
    setTargetDate(today);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmountPaise = parseRupeesInput(targetRaw, false);
    const monthlyCommitmentPaise = parseRupeesInput(monthlyRaw || '0', false) ?? 0;
    if (!name.trim() || !targetAmountPaise || targetAmountPaise <= 0) return;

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
    if (!paise || paise <= 0) return;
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Savings Goals
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
            Track dedicated reserves and milestones independently so savings transfers never distort
            ordinary spending budgets.
          </p>
        </div>
        <button
          type="button"
          disabled={atLimit}
          onClick={openNewGoal}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>New Goal</span>
        </button>
      </div>

      {atLimit && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200">
          <span>
            Free tier preview supports up to {plan.maxGoals} savings goals. Switch to Personal Pro
            for unlimited goals.
          </span>
          <button
            type="button"
            onClick={() => setPlanPreview('personal_pro')}
            className="whitespace-nowrap rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-[#0D0F12]"
          >
            Preview Personal Pro
          </button>
        </div>
      )}

      {/* Overall Goals Summary */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Total Saved Across Goals</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0A875D] dark:text-[#2EE6A6]">
            {formatINR(goalsSummary.totalSavedPaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Combined Target</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {formatINR(goalsSummary.totalTargetPaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Overall Progress</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {goalsSummary.overallProgressPercent}%
          </div>
        </div>
      </section>

      {/* Goal Cards */}
      {goalsSummary.evaluations.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-12 text-center">
          <Target className="mx-auto h-8 w-8 text-[#9AA3B2]" />
          <p className="mt-3 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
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
                ? 'text-[#0A875D] dark:text-[#2EE6A6]'
                : ev.status === 'behind'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-[#6B7280] dark:text-[#848E9F]';

            return (
              <div
                key={ev.goal.id}
                className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-bold">{ev.goal.name}</h2>
                      {ev.goal.description && (
                        <p className="mt-0.5 text-xs text-[#5C6675] dark:text-[#8E99AA]">
                          {ev.goal.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs font-semibold ${statusColor}`}>{statusText}</span>
                      <button
                        type="button"
                        onClick={() => deleteGoal(ev.goal.id)}
                        aria-label={`Delete ${ev.goal.name}`}
                        className="h-8 w-8 flex items-center justify-center rounded-lg text-[#6B7280] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-bold tabular-nums text-[#0A875D] dark:text-[#2EE6A6]">
                      {formatINR(ev.savedPaise, { lang })}
                    </span>
                    <span className="font-mono text-xs text-[#6B7280] dark:text-[#848E9F]">
                      of {formatINR(ev.goal.targetAmountPaise, { lang })} ({ev.progressPercent}%)
                    </span>
                  </div>

                  <div className="mt-2 h-2.5 w-full rounded-full bg-[#EEF1F5] dark:bg-[#232833] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        ev.status === 'behind'
                          ? 'bg-amber-500'
                          : 'bg-[#0A875D] dark:bg-[#2EE6A6]'
                      }`}
                      style={{ width: `${Math.max(3, ev.progressPercent)}%` }}
                    />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-[#6B7280] dark:text-[#848E9F]">
                    <div>
                      Target Date:{' '}
                      <span className="font-mono font-medium text-[#10141B] dark:text-[#F3F5F8]">
                        {formatDisplayDate(ev.goal.targetDate, lang, 'medium')}
                      </span>
                    </div>
                    <div>
                      Est. Completion:{' '}
                      <span className="font-mono font-medium text-[#10141B] dark:text-[#F3F5F8]">
                        {ev.estimatedCompletionDate
                          ? formatDisplayDate(ev.estimatedCompletionDate, lang, 'medium')
                          : 'Set monthly plan'}
                      </span>
                    </div>
                  </div>

                  {/* Recent Contributions */}
                  {ev.goal.contributions.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-[#E4E7EC] dark:border-[#252A34] space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#848E9F]">
                        Recent Activity
                      </div>
                      {ev.goal.contributions.slice(0, 3).map((c) => (
                        <div key={c.id} className="flex items-center justify-between text-xs">
                          <span className="truncate text-[#4B5563] dark:text-[#9AA3B2]">
                            {c.date} · {c.note}
                          </span>
                          <span
                            className={`font-mono font-semibold tabular-nums ${
                              c.amountPaise >= 0
                                ? 'text-[#0A875D] dark:text-[#2EE6A6]'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {formatINR(c.amountPaise, { lang, showSign: true })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#E4E7EC] dark:border-[#252A34]">
                  <button
                    type="button"
                    onClick={() => {
                      setContribGoal(ev.goal);
                      setContribDirection('deposit');
                      setContribAmountRaw('');
                      setContribNote('');
                    }}
                    className="flex-1 min-h-[40px] rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    <span>Add Contribution</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContribGoal(ev.goal);
                      setContribDirection('withdraw');
                      setContribAmountRaw('');
                      setContribNote('');
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl border border-[#DCE2EA] dark:border-[#2C323E] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#F3F5F8] dark:hover:bg-[#1E242E] cursor-pointer"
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

      {/* Create Goal Modal */}
      {goalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setGoalModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E7EC] dark:border-[#252A34]">
              <h2 className="font-display text-lg font-bold">Create Savings Goal</h2>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-[#6B7280]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveGoal} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Goal Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Home Down Payment"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional milestone description"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Target Amount (INR)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={targetRaw}
                    onChange={(e) => setTargetRaw(e.target.value)}
                    placeholder="250000"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Monthly Plan (INR)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={monthlyRaw}
                    onChange={(e) => setMonthlyRaw(e.target.value)}
                    placeholder="15000"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Target Date</label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGoalModalOpen(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#DCE2EA] dark:border-[#2C323E] text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-sm font-semibold"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setContribGoal(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-bold">
              {contribDirection === 'deposit' ? 'Add Contribution' : 'Record Withdrawal'}
            </h2>
            <p className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F]">{contribGoal.name}</p>
            <form onSubmit={handleContribSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Amount (INR)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={contribAmountRaw}
                  onChange={(e) => setContribAmountRaw(e.target.value)}
                  placeholder="10000"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Note</label>
                <input
                  type="text"
                  value={contribNote}
                  onChange={(e) => setContribNote(e.target.value)}
                  placeholder="e.g., Monthly transfer"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setContribGoal(null)}
                  className="min-h-[40px] px-4 rounded-xl border border-[#DCE2EA] dark:border-[#2C323E] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-xs font-semibold"
                >
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
