import type { SavingsGoal } from './types';
import { addMonthsPreservingDay, diffDays, parseDateParts } from './dates';

export type GoalTrackStatus = 'completed' | 'on_track' | 'behind' | 'no_plan';

export interface SavingsGoalEvaluation {
  goal: SavingsGoal;
  savedPaise: number;
  remainingPaise: number;
  progressPercent: number;
  daysUntilTarget: number;
  requiredMonthlyPaise: number;
  estimatedCompletionDate: string | null;
  status: GoalTrackStatus;
}

export interface AllGoalsSummary {
  evaluations: SavingsGoalEvaluation[];
  totalSavedPaise: number;
  totalTargetPaise: number;
  overallProgressPercent: number;
  behindCount: number;
}

/**
 * Evaluates a savings goal using its contributions history without double-counting
 * contributions as ordinary expenses.
 */
export function evaluateSavingsGoal(goal: SavingsGoal, today: string): SavingsGoalEvaluation {
  const rawSaved = goal.contributions.reduce((sum, item) => sum + item.amountPaise, 0);
  const savedPaise = Math.max(0, rawSaved);
  const remainingPaise = Math.max(0, goal.targetAmountPaise - savedPaise);
  const progressPercent =
    goal.targetAmountPaise > 0
      ? Math.min(100, Math.round((savedPaise / goal.targetAmountPaise) * 100))
      : 0;
  const daysUntilTarget = diffDays(today, goal.targetDate);
  const monthsRemaining = Math.max(1, Math.ceil(Math.max(1, daysUntilTarget) / 30));
  const requiredMonthlyPaise =
    remainingPaise > 0 ? Math.ceil(remainingPaise / monthsRemaining) : 0;

  if (remainingPaise === 0 && goal.targetAmountPaise > 0) {
    return {
      goal,
      savedPaise,
      remainingPaise: 0,
      progressPercent: 100,
      daysUntilTarget,
      requiredMonthlyPaise: 0,
      estimatedCompletionDate: today,
      status: 'completed',
    };
  }

  if (goal.monthlyCommitmentPaise <= 0) {
    return {
      goal,
      savedPaise,
      remainingPaise,
      progressPercent,
      daysUntilTarget,
      requiredMonthlyPaise,
      estimatedCompletionDate: null,
      status: daysUntilTarget < 0 ? 'behind' : 'no_plan',
    };
  }

  const monthsNeeded = Math.ceil(remainingPaise / goal.monthlyCommitmentPaise);
  const todayDay = parseDateParts(today)?.day ?? 1;
  const estimatedCompletionDate = addMonthsPreservingDay(today, monthsNeeded, todayDay);

  let status: GoalTrackStatus = 'on_track';
  if (daysUntilTarget < 0 || estimatedCompletionDate > goal.targetDate) {
    status = 'behind';
  }

  return {
    goal,
    savedPaise,
    remainingPaise,
    progressPercent,
    daysUntilTarget,
    requiredMonthlyPaise,
    estimatedCompletionDate,
    status,
  };
}

export function evaluateAllSavingsGoals(
  goals: SavingsGoal[],
  today: string
): AllGoalsSummary {
  const evaluations = goals.map((g) => evaluateSavingsGoal(g, today));
  const totalSavedPaise = evaluations.reduce((sum, e) => sum + e.savedPaise, 0);
  const totalTargetPaise = evaluations.reduce((sum, e) => sum + e.goal.targetAmountPaise, 0);
  const overallProgressPercent =
    totalTargetPaise > 0 ? Math.min(100, Math.round((totalSavedPaise / totalTargetPaise) * 100)) : 0;
  const behindCount = evaluations.filter((e) => e.status === 'behind').length;

  return {
    evaluations,
    totalSavedPaise,
    totalTargetPaise,
    overallProgressPercent,
    behindCount,
  };
}
