import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type Transaction,
} from './types';
import { addDays, addMonthsToMonthKey, formatShortDate, getMonthKey } from './dates';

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
  label?: string;
  incomePaise: number;
  expensePaise: number;
  netPaise: number;
}

export type AnalyticsRange = '30d' | '90d' | '6m' | '12m';

export interface AnomalyAlert {
  category: ExpenseCategory;
  currentPaise: number;
  baselineAvgPaise: number;
  deviationPercent: number;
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
  anomalies: AnomalyAlert[];
}

export function calculateAnalytics(
  transactions: Transaction[],
  today: string,
  trendMonthsCount = 6,
  asOfDate: string = today
): AnalyticsSummary {
  const monthKey = getMonthKey(today);
  const previousMonthKey = addMonthsToMonthKey(monthKey, -1);
  const asOfMonthKey = getMonthKey(asOfDate);

  let totalIncomePaise = 0;
  let totalExpensePaise = 0;

  const currentByCat = new Map<ExpenseCategory, { sum: number; count: number }>();
  const prevByCat = new Map<ExpenseCategory, number>();
  const historicalCatSums = new Map<ExpenseCategory, Map<string, number>>();
  for (const cat of EXPENSE_CATEGORIES) {
    currentByCat.set(cat, { sum: 0, count: 0 });
    prevByCat.set(cat, 0);
    historicalCatSums.set(cat, new Map());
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
    // Transfers NEVER count as income or expense
    if (tx.type === 'transfer') continue;

    const mk = getMonthKey(tx.date);
    if (mk === asOfMonthKey && tx.date > asOfDate) continue;

    const bucket = trendMap.get(mk);
    if (bucket) {
      if (tx.type === 'income') bucket.income += tx.amountPaise;
      else if (tx.type === 'expense') bucket.expense += tx.amountPaise;
    }

    if (mk === monthKey) {
      if (tx.type === 'income') {
        totalIncomePaise += tx.amountPaise;
      } else if (tx.type === 'expense') {
        totalExpensePaise += tx.amountPaise;
        const cat = tx.category as ExpenseCategory;
        const cur = currentByCat.get(cat);
        if (cur) {
          cur.sum += tx.amountPaise;
          cur.count += 1;
        }
      }
    } else if (tx.type === 'expense') {
      const cat = tx.category as ExpenseCategory;
      if (mk === previousMonthKey) {
        prevByCat.set(cat, (prevByCat.get(cat) ?? 0) + tx.amountPaise);
      }
      if (mk < monthKey) {
        const hist = historicalCatSums.get(cat);
        if (hist) {
          hist.set(mk, (hist.get(mk) ?? 0) + tx.amountPaise);
        }
      }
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

  // Detect spending anomalies (>= 25% above historical monthly average for a category)
  const anomalies: AnomalyAlert[] = [];
  for (const item of categoryBreakdown) {
    const histMap = historicalCatSums.get(item.category);
    if (!histMap || histMap.size === 0 || item.amountPaise <= 0) continue;
    let totalHist = 0;
    for (const v of histMap.values()) totalHist += v;
    const baselineAvgPaise = Math.round(totalHist / histMap.size);
    if (baselineAvgPaise > 0) {
      const deviationPercent = Math.round(
        ((item.amountPaise - baselineAvgPaise) / baselineAvgPaise) * 100
      );
      if (deviationPercent >= 25) {
        anomalies.push({
          category: item.category,
          currentPaise: item.amountPaise,
          baselineAvgPaise,
          deviationPercent,
        });
      }
    }
  }
  anomalies.sort((a, b) => b.deviationPercent - a.deviationPercent);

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
    anomalies,
  };
}

export interface RangeAnalyticsSummary {
  range: AnalyticsRange;
  startDate: string;
  endDate: string;
  incomePaise: number;
  expensePaise: number;
  netPaise: number;
  savingsRatePercent: number | null;
  categoryTotals: Array<{ category: ExpenseCategory; amountPaise: number; sharePercent: number }>;
  trendPoints: MonthlyTrendPoint[];
}

export function calculateRangeAnalytics(
  transactions: Transaction[],
  today: string,
  range: AnalyticsRange
): RangeAnalyticsSummary {
  const daysLookup: Record<AnalyticsRange, number> = {
    '30d': 29,
    '90d': 89,
    '6m': 179,
    '12m': 364,
  };

  const startDate = addDays(today, -daysLookup[range]);
  const endDate = today;

  let incomePaise = 0;
  let expensePaise = 0;
  const catMap = new Map<ExpenseCategory, number>();
  for (const cat of EXPENSE_CATEGORIES) catMap.set(cat, 0);

  const rangeTxs: Transaction[] = [];
  for (const tx of transactions) {
    if (tx.type === 'transfer') continue;
    if (tx.date < startDate || tx.date > endDate) continue;
    rangeTxs.push(tx);
    if (tx.type === 'income') {
      incomePaise += tx.amountPaise;
    } else if (tx.type === 'expense') {
      expensePaise += tx.amountPaise;
      const cat = tx.category as ExpenseCategory;
      catMap.set(cat, (catMap.get(cat) ?? 0) + tx.amountPaise);
    }
  }

  const categoryTotals = EXPENSE_CATEGORIES.map((category) => {
    const amountPaise = catMap.get(category) ?? 0;
    return {
      category,
      amountPaise,
      sharePercent: expensePaise > 0 ? (amountPaise / expensePaise) * 100 : 0,
    };
  }).sort((a, b) => b.amountPaise - a.amountPaise);

  let trendPoints: MonthlyTrendPoint[];

  if (range === '30d') {
    // 5 weekly buckets strictly aligned to [startDate, endDate]
    const buckets: Array<{ start: string; end: string; label: string; income: number; expense: number }> = [];
    for (let i = 0; i < 5; i += 1) {
      const bStart = addDays(startDate, i * 6);
      const bEnd = i === 4 ? endDate : addDays(startDate, i * 6 + 5);
      buckets.push({
        start: bStart,
        end: bEnd > endDate ? endDate : bEnd,
        label: formatShortDate(bStart, 'en'),
        income: 0,
        expense: 0,
      });
    }
    for (const tx of rangeTxs) {
      const bucket = buckets.find((b) => tx.date >= b.start && tx.date <= b.end);
      if (bucket) {
        if (tx.type === 'income') bucket.income += tx.amountPaise;
        else if (tx.type === 'expense') bucket.expense += tx.amountPaise;
      }
    }
    trendPoints = buckets.map((b) => ({
      monthKey: b.start.slice(0, 7),
      label: b.label,
      incomePaise: b.income,
      expensePaise: b.expense,
      netPaise: b.income - b.expense,
    }));
  } else {
    // Monthly buckets strictly spanning startDate..endDate
    const startMk = getMonthKey(startDate);
    const endMk = getMonthKey(endDate);
    const monthKeys: string[] = [];
    let cur = startMk;
    let safety = 0;
    while (cur <= endMk && safety < 24) {
      monthKeys.push(cur);
      cur = addMonthsToMonthKey(cur, 1);
      safety += 1;
    }
    const map = new Map<string, { income: number; expense: number }>();
    for (const mk of monthKeys) map.set(mk, { income: 0, expense: 0 });
    for (const tx of rangeTxs) {
      const b = map.get(getMonthKey(tx.date));
      if (b) {
        if (tx.type === 'income') b.income += tx.amountPaise;
        else if (tx.type === 'expense') b.expense += tx.amountPaise;
      }
    }
    trendPoints = monthKeys.map((mk) => {
      const b = map.get(mk) ?? { income: 0, expense: 0 };
      return {
        monthKey: mk,
        incomePaise: b.income,
        expensePaise: b.expense,
        netPaise: b.income - b.expense,
      };
    });
  }

  const netPaise = incomePaise - expensePaise;
  const savingsRatePercent =
    incomePaise > 0 ? Math.round((netPaise / incomePaise) * 100) : null;

  return {
    range,
    startDate,
    endDate,
    incomePaise,
    expensePaise,
    netPaise,
    savingsRatePercent,
    categoryTotals,
    trendPoints,
  };
}

export function derivePrimaryInsight(
  categoryBreakdown: CategoryBreakdownItem[],
  totalExpensePaise: number
): FinancialInsight {
  if (totalExpensePaise <= 0) {
    return { kind: 'no-data' };
  }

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
