import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type Transaction,
} from './types';
import { addMonthsToMonthKey, getMonthKey } from './dates';

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  amountPaise: number;
  sharePercent: number;
  previousMonthPaise: number;
  changePercent: number | null; // null if previous month was 0 or missing
  transactionCount: number;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  incomePaise: number;
  expensePaise: number;
  netPaise: number;
}

export type FinancialInsight =
  | {
      kind: 'category-increase';
      category: ExpenseCategory;
      percent: number;
      currentPaise: number;
      previousPaise: number;
    }
  | {
      kind: 'category-decrease';
      category: ExpenseCategory;
      percent: number;
      currentPaise: number;
      previousPaise: number;
    }
  | {
      kind: 'new-category-spend';
      category: ExpenseCategory;
      currentPaise: number;
    }
  | {
      kind: 'top-category';
      category: ExpenseCategory;
      sharePercent: number;
      currentPaise: number;
    }
  | {
      kind: 'no-data';
    };

export interface AnalyticsSummary {
  monthKey: string;
  previousMonthKey: string;
  totalIncomePaise: number;
  totalExpensePaise: number;
  netSavingsPaise: number;
  savingsRatePercent: number | null;
  categoryBreakdown: CategoryBreakdownItem[];
  topCategories: CategoryBreakdownItem[];
  monthlyTrend: MonthlyTrendPoint[];
  insight: FinancialInsight;
}

export function calculateAnalytics(
  transactions: Transaction[],
  today: string,
  trendMonthsCount = 6
): AnalyticsSummary {
  const monthKey = getMonthKey(today);
  const previousMonthKey = addMonthsToMonthKey(monthKey, -1);

  let totalIncomePaise = 0;
  let totalExpensePaise = 0;

  const currentByCat = new Map<ExpenseCategory, { sum: number; count: number }>();
  const prevByCat = new Map<ExpenseCategory, number>();
  for (const cat of EXPENSE_CATEGORIES) {
    currentByCat.set(cat, { sum: 0, count: 0 });
    prevByCat.set(cat, 0);
  }

  const trendKeys: string[] = [];
  for (let i = trendMonthsCount - 1; i >= 0; i -= 1) {
    trendKeys.push(addMonthsToMonthKey(monthKey, -i));
  }
  const trendMap = new Map<string, { income: number; expense: number }>();
  for (const tk of trendKeys) {
    trendMap.set(tk, { income: 0, expense: 0 });
  }

  for (const tx of transactions) {
    const mk = getMonthKey(tx.date);
    const bucket = trendMap.get(mk);
    if (bucket) {
      if (tx.type === 'income') bucket.income += tx.amountPaise;
      else bucket.expense += tx.amountPaise;
    }

    if (mk === monthKey) {
      if (tx.type === 'income') {
        totalIncomePaise += tx.amountPaise;
      } else {
        totalExpensePaise += tx.amountPaise;
        const cat = tx.category as ExpenseCategory;
        const cur = currentByCat.get(cat);
        if (cur) {
          cur.sum += tx.amountPaise;
          cur.count += 1;
        }
      }
    } else if (mk === previousMonthKey && tx.type === 'expense') {
      const cat = tx.category as ExpenseCategory;
      prevByCat.set(cat, (prevByCat.get(cat) ?? 0) + tx.amountPaise);
    }
  }

  const categoryBreakdown: CategoryBreakdownItem[] = EXPENSE_CATEGORIES.map((category) => {
    const cur = currentByCat.get(category) ?? { sum: 0, count: 0 };
    const previousMonthPaise = prevByCat.get(category) ?? 0;
    const sharePercent = totalExpensePaise > 0 ? (cur.sum / totalExpensePaise) * 100 : 0;
    const changePercent =
      previousMonthPaise > 0
        ? Math.round(((cur.sum - previousMonthPaise) / previousMonthPaise) * 100)
        : null;
    return {
      category,
      amountPaise: cur.sum,
      sharePercent,
      previousMonthPaise,
      changePercent,
      transactionCount: cur.count,
    };
  }).sort((a, b) => b.amountPaise - a.amountPaise);

  const topCategories = categoryBreakdown.filter((c) => c.amountPaise > 0).slice(0, 4);

  const monthlyTrend: MonthlyTrendPoint[] = trendKeys.map((mk) => {
    const data = trendMap.get(mk) ?? { income: 0, expense: 0 };
    return {
      monthKey: mk,
      incomePaise: data.income,
      expensePaise: data.expense,
      netPaise: data.income - data.expense,
    };
  });

  const insight = derivePrimaryInsight(categoryBreakdown, totalExpensePaise);
  const netSavingsPaise = totalIncomePaise - totalExpensePaise;
  const savingsRatePercent =
    totalIncomePaise > 0 ? Math.round((netSavingsPaise / totalIncomePaise) * 100) : null;

  return {
    monthKey,
    previousMonthKey,
    totalIncomePaise,
    totalExpensePaise,
    netSavingsPaise,
    savingsRatePercent,
    categoryBreakdown,
    topCategories,
    monthlyTrend,
    insight,
  };
}

export function derivePrimaryInsight(
  categoryBreakdown: CategoryBreakdownItem[],
  totalExpensePaise: number
): FinancialInsight {
  if (totalExpensePaise <= 0) {
    return { kind: 'no-data' };
  }

  // Prefer the most significant meaningful increase vs previous month
  const significantIncrease = categoryBreakdown
    .filter((c) => c.amountPaise > 0 && c.previousMonthPaise > 0 && (c.changePercent ?? 0) >= 10)
    .sort((a, b) => (b.changePercent ?? 0) - (a.changePercent ?? 0))[0];

  if (significantIncrease && significantIncrease.changePercent !== null) {
    return {
      kind: 'category-increase',
      category: significantIncrease.category,
      percent: significantIncrease.changePercent,
      currentPaise: significantIncrease.amountPaise,
      previousPaise: significantIncrease.previousMonthPaise,
    };
  }

  // Otherwise highlight biggest meaningful savings vs previous month
  const significantDecrease = categoryBreakdown
    .filter((c) => c.previousMonthPaise > 0 && (c.changePercent ?? 0) <= -10)
    .sort((a, b) => (a.changePercent ?? 0) - (b.changePercent ?? 0))[0];

  if (significantDecrease && significantDecrease.changePercent !== null) {
    return {
      kind: 'category-decrease',
      category: significantDecrease.category,
      percent: Math.abs(significantDecrease.changePercent),
      currentPaise: significantDecrease.amountPaise,
      previousPaise: significantDecrease.previousMonthPaise,
    };
  }

  // Handle zero or missing previous month gracefully
  const top = categoryBreakdown[0];
  if (top && top.amountPaise > 0) {
    if (top.previousMonthPaise === 0) {
      return {
        kind: 'new-category-spend',
        category: top.category,
        currentPaise: top.amountPaise,
      };
    }
    return {
      kind: 'top-category',
      category: top.category,
      sharePercent: Math.round(top.sharePercent),
      currentPaise: top.amountPaise,
    };
  }

  return { kind: 'no-data' };
}
