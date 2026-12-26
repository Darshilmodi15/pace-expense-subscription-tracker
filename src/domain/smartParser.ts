import {
  EXPENSE_CATEGORIES,
  type Bill,
  type BudgetsConfig,
  type ExpenseCategory,
  type Subscription,
  type Transaction,
} from './types';
import { addDays, getMonthKey } from './dates';
import { calculateSafeToSpend, evaluateAllBudgets, evaluateBudgetForMonth, type BudgetStatus } from './budgets';
import { calculateMonthEndForecast } from './forecast';
import { calculateAnalytics } from './analytics';
import { parseRupeesInput } from './money';

// ---------------------------------------------------------------------------
// 1. INDIAN MERCHANT AUTO-CATEGORIZER & NATURAL-LANGUAGE SMART QUICK-ADD
// ---------------------------------------------------------------------------

const MERCHANT_RULES: Array<{ category: ExpenseCategory; keywords: string[] }> = [
  {
    category: 'Food',
    keywords: [
      'swiggy', 'zomato', 'blinkit', 'zepto', 'bigbasket', 'instamart', 'dunzo',
      'blue tokai', 'starbucks', 'third wave', 'chai', 'coffee', 'cafe', 'lunch',
      'dinner', 'breakfast', 'brunch', 'biryani', 'pizza', 'burger', 'groceries',
      'grocery', 'supermarket', 'toit', 'restaurant', 'dining', 'bakery', 'snacks',
      'vegetables', 'fruits', 'milk', 'dairy', 'canteen', 'thali',
    ],
  },
  {
    category: 'Travel',
    keywords: [
      'uber', 'ola', 'rapido', 'blu smart', 'blusmart', 'metro', 'namma metro',
      'indigo', 'air india', 'vistara', 'akasa', 'irctc', 'rail', 'train',
      'petrol', 'diesel', 'fuel', 'hpcl', 'bpcl', 'iocl', 'shell', 'fastag',
      'toll', 'airport', 'cab', 'auto', 'rickshaw', 'flight', 'bus', 'redbus',
      'makemytrip', 'goibibo', 'parking', 'commute',
    ],
  },
  {
    category: 'Bills',
    keywords: [
      'bescom', 'tata power', 'adani electricity', 'msedcl', 'electricity', 'power bill',
      'water bill', 'gas bill', 'indane', 'hp gas', 'jiofiber', 'jio', 'airtel',
      'act fibernet', 'vi ', 'vodafone', 'bsnl', 'broadband', 'wifi', 'internet',
      'mobile recharge', 'postpaid', 'prepaid', 'netflix', 'spotify', 'youtube',
      'icloud', 'hotstar', 'disney', 'sony liv', 'aws', 'figma', 'notion', 'github',
      'dth', 'tataplay', 'maintenance', 'utility', 'bill',
    ],
  },
  {
    category: 'Shopping',
    keywords: [
      'amazon', 'flipkart', 'myntra', 'ajio', 'nykaa', 'meesho', 'tata cliq',
      'croma', 'reliance digital', 'vijay sales', 'decathlon', 'asics', 'nike',
      'adidas', 'puma', 'zara', 'h&m', 'uniqlo', 'westside', 'ikea', 'shoes',
      'clothes', 'shirt', 'jeans', 'dress', 'earbuds', 'laptop', 'phone', 'watch',
      'lamp', 'keyboard', 'headphone', 'shopping', 'mall', 'electronics',
    ],
  },
  {
    category: 'Rent',
    keywords: [
      'rent', 'lease', 'landlord', 'nobroker', 'housing', 'society', 'pg ',
      'hostel', 'co-working', 'coworking', 'apartment', 'flat rent', 'deposit',
    ],
  },
];

const INCOME_KEYWORDS = [
  'salary', 'freelance', 'payout', 'bonus', 'dividend', 'interest', 'refund',
  'cashback', 'stipend', 'invoice paid', 'retainer', 'honorarium', 'received',
  'credited', 'income',
];

export function autoCategorizeIndianMerchant(text: string): ExpenseCategory | null {
  const lower = ` ${text.toLowerCase()} `;
  for (const rule of MERCHANT_RULES) {
    for (const kw of rule.keywords) {
      if (lower.includes(kw)) {
        return rule.category;
      }
    }
  }
  return null;
}

export interface ParsedQuickAdd {
  amountPaise: number | null;
  type: 'expense' | 'income';
  category: ExpenseCategory | 'Income';
  date: string;
  note: string;
  confidence: 'high' | 'medium' | 'low';
}

export function parseNaturalLanguageTransaction(
  input: string,
  today: string
): ParsedQuickAdd {
  const raw = input.trim();
  if (!raw) {
    return {
      amountPaise: null,
      type: 'expense',
      category: 'Food',
      date: today,
      note: '',
      confidence: 'low',
    };
  }

  let working = raw;
  let date = today;

  // Date keywords
  if (/\byesterday\b/i.test(working)) {
    date = addDays(today, -1);
    working = working.replace(/\byesterday\b/gi, ' ');
  } else if (/\btoday\b/i.test(working)) {
    date = today;
    working = working.replace(/\btoday\b/gi, ' ');
  } else {
    const daysAgoMatch = working.match(/\b(\d{1,2})\s+days?\s+ago\b/i);
    if (daysAgoMatch) {
      const n = Math.min(60, Math.max(1, Number(daysAgoMatch[1])));
      date = addDays(today, -n);
      working = working.replace(daysAgoMatch[0], ' ');
    }
  }

  // Extract amount: supports ₹1,250.50, Rs 450, 1.5k, or plain numeric token
  let amountPaise: number | null = null;
  const kMatch = working.match(/(?:₹|rs\.?\s*)?(\d+(?:\.\d{1,2})?)\s*k\b/i);
  if (kMatch) {
    const val = Number(kMatch[1]) * 1000;
    if (Number.isFinite(val) && val > 0) {
      amountPaise = Math.round(val * 100);
      working = working.replace(kMatch[0], ' ');
    }
  } else {
    const amtMatch = working.match(/(?:₹|rs\.?\s*)?(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/i);
    if (amtMatch) {
      const parsed = parseRupeesInput(amtMatch[1], false);
      if (parsed !== null) {
        amountPaise = parsed;
        working = working.replace(amtMatch[0], ' ');
      }
    }
  }

  const lowerAll = raw.toLowerCase();
  const isIncome = INCOME_KEYWORDS.some((kw) => lowerAll.includes(kw));
  const matchedCat = autoCategorizeIndianMerchant(raw);

  // Clean up note
  const cleanedNote = working
    .replace(/\b(spent|paid|for|on|at|via|upi|card|rs\.?|inr|rupees?)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const note = cleanedNote
    ? cleanedNote.charAt(0).toUpperCase() + cleanedNote.slice(1)
    : raw;

  const type: 'expense' | 'income' = isIncome ? 'income' : 'expense';
  const category: ExpenseCategory | 'Income' = isIncome ? 'Income' : (matchedCat ?? 'Other');

  const confidence: 'high' | 'medium' | 'low' =
    amountPaise !== null && (isIncome || matchedCat !== null)
      ? 'high'
      : amountPaise !== null
        ? 'medium'
        : 'low';

  return {
    amountPaise,
    type,
    category,
    date,
    note,
    confidence,
  };
}

// ---------------------------------------------------------------------------
// 2. FINANCIAL HEALTH SCORE (0–100) + 50/30/20 RULE BREAKDOWN
// ---------------------------------------------------------------------------

export interface FinancialHealthSummary {
  score: number; // 0..100
  grade: 'Strong Pace' | 'Steady' | 'Needs Attention' | 'At Risk';
  breakdown: {
    savingsScore: number; // 0..35
    budgetScore: number; // 0..30
    renewalScore: number; // 0..20
    carryOverScore: number; // 0..15
  };
  fiftyThirtyTwenty: {
    needsPct: number; // Rent + Bills + Food
    wantsPct: number; // Shopping + Travel + Other
    savingsPct: number; // Savings share of income (or remaining %)
    hasIncome: boolean;
  };
  tip: string;
}

export function calculateFinancialHealthScore(params: {
  transactions: Transaction[];
  subscriptions: Subscription[];
  budgets: BudgetsConfig;
  today: string;
}): FinancialHealthSummary {
  const { transactions, subscriptions, budgets, today } = params;
  const monthKey = getMonthKey(today);
  const analytics = calculateAnalytics(transactions, today, 6, today);
  const budgetsSummary = evaluateAllBudgets(transactions, budgets, monthKey, today);
  const safe = calculateSafeToSpend(transactions, subscriptions, budgets, today, today);

  // 1. Savings Rate (35 pts max): >= 30% savings rate earns full 35 pts
  let savingsScore = 18;
  if (analytics.savingsRatePercent !== null) {
    const clamped = Math.max(0, Math.min(35, (analytics.savingsRatePercent / 30) * 35));
    savingsScore = Math.round(clamped);
  } else if (analytics.totalExpensePaise === 0) {
    savingsScore = 25;
  }

  // 2. Budget Adherence (30 pts max): penalize exceeded (-9) and warning (-4) budgets
  let budgetScore = 30;
  if (budgetsSummary.overall.status === 'exceeded') budgetScore -= 12;
  else if (budgetsSummary.overall.status === 'warning') budgetScore -= 5;
  for (const cat of EXPENSE_CATEGORIES) {
    const st = budgetsSummary.categories[cat].status;
    if (st === 'exceeded') budgetScore -= 5;
    else if (st === 'warning') budgetScore -= 2;
  }
  budgetScore = Math.max(0, Math.min(30, budgetScore));

  // 3. Renewal Coverage (20 pts max): cautious remaining >= 0 earns full 20 pts
  let renewalScore = 20;
  if (safe.hasBudget && safe.cautiousRemainingPaise !== null) {
    if (safe.cautiousRemainingPaise < 0) {
      renewalScore = 6;
    } else if (safe.unpaidRenewalsDuePaise > 0 && safe.remainingPaise !== null && safe.remainingPaise > 0) {
      const renewalRatio = safe.unpaidRenewalsDuePaise / safe.remainingPaise;
      renewalScore = renewalRatio > 0.5 ? 13 : 20;
    }
  }

  // 4. Carry-Over Momentum (15 pts max): positive opening carry-over earns 15 pts
  let carryOverScore = 10;
  if (budgetsSummary.overall.monthlyBudgetPaise !== null) {
    if (budgetsSummary.overall.openingCarryOverPaise > 0) carryOverScore = 15;
    else if (budgetsSummary.overall.openingCarryOverPaise === 0) carryOverScore = 11;
    else carryOverScore = 5;
  }

  const score = Math.max(0, Math.min(100, savingsScore + budgetScore + renewalScore + carryOverScore));
  const grade: FinancialHealthSummary['grade'] =
    score >= 80
      ? 'Strong Pace'
      : score >= 65
        ? 'Steady'
        : score >= 45
          ? 'Needs Attention'
          : 'At Risk';

  // 50/30/20 Breakdown
  const catSpent = new Map<ExpenseCategory, number>();
  for (const item of analytics.categoryBreakdown) {
    catSpent.set(item.category, item.amountPaise);
  }
  const needsPaise =
    (catSpent.get('Rent') ?? 0) + (catSpent.get('Bills') ?? 0) + (catSpent.get('Food') ?? 0);
  const wantsPaise =
    (catSpent.get('Shopping') ?? 0) + (catSpent.get('Travel') ?? 0) + (catSpent.get('Other') ?? 0);

  const hasIncome = analytics.totalIncomePaise > 0;
  const denom = hasIncome ? analytics.totalIncomePaise : Math.max(1, needsPaise + wantsPaise);
  const needsPct = Math.round((needsPaise / denom) * 100);
  const wantsPct = Math.round((wantsPaise / denom) * 100);
  const savingsPct = hasIncome ? Math.max(0, Math.round((analytics.netSavingsPaise / denom) * 100)) : 0;

  let tip = 'Your daily spending pace is aligned with your monthly target.';
  if (budgetsSummary.alerts.some((a) => a.status === 'exceeded')) {
    const first = budgetsSummary.alerts.find((a) => a.status === 'exceeded')!;
    tip = `${first.scope === 'overall' ? 'Overall' : first.scope} budget is exceeded — pause discretionary purchases to protect carry-over.`;
  } else if (safe.unpaidRenewalsDuePaise > 0 && safe.cautiousRemainingPaise !== null && safe.cautiousRemainingPaise < 0) {
    tip = 'Upcoming subscription renewals exceed remaining budget — review paused or duplicate plans.';
  } else if (analytics.savingsRatePercent !== null && analytics.savingsRatePercent < 20) {
    tip = 'Savings rate is under 20% this month — trimming discretionary Wants can boost your reserve.';
  } else if (budgetsSummary.overall.openingCarryOverPaise > 0) {
    tip = 'Positive budget carry-over is giving you extra breathing room this month.';
  }

  return {
    score,
    grade,
    breakdown: {
      savingsScore,
      budgetScore,
      renewalScore,
      carryOverScore,
    },
    fiftyThirtyTwenty: {
      needsPct,
      wantsPct,
      savingsPct,
      hasIncome,
    },
    tip,
  };
}

// ---------------------------------------------------------------------------
// 3. "CAN I AFFORD THIS?" PRE-PURCHASE IMPACT SIMULATOR
// ---------------------------------------------------------------------------

export interface AffordabilitySimulation {
  amountPaise: number;
  category: ExpenseCategory;
  beforeSafeDailyPaise: number | null;
  afterSafeDailyPaise: number | null;
  beforeCautiousDailyPaise: number | null;
  afterCautiousDailyPaise: number | null;
  categoryBeforePct: number | null;
  categoryAfterPct: number | null;
  categoryStatusBefore: BudgetStatus;
  categoryStatusAfter: BudgetStatus;
  forecastBeforePaise: number;
  forecastAfterPaise: number;
  availableOverallBudgetPaise: number | null;
  nextMonthCarryOverDeltaPaise: number; // always -amountPaise
  verdict: 'safe' | 'caution' | 'risk';
  explanation: string;
}

export function simulatePurchaseAffordability(params: {
  amountPaise: number;
  category: ExpenseCategory;
  transactions: Transaction[];
  subscriptions: Subscription[];
  budgets: BudgetsConfig;
  today: string;
}): AffordabilitySimulation {
  const { amountPaise, category, transactions, subscriptions, budgets, today } = params;
  const monthKey = getMonthKey(today);

  const syntheticTx: Transaction = {
    id: '__sim_purchase__',
    date: today,
    type: 'expense',
    category,
    amountPaise,
    note: 'Simulated purchase',
    recurring: false,
    workspace: 'personal',
  };

  const withPurchase = [...transactions, syntheticTx];

  const safeBefore = calculateSafeToSpend(transactions, subscriptions, budgets, today, today);
  const safeAfter = calculateSafeToSpend(withPurchase, subscriptions, budgets, today, today);

  const catBudget = budgets.categories[category] ?? null;
  const catBefore = evaluateBudgetForMonth(transactions, catBudget, monthKey, category, today);
  const catAfter = evaluateBudgetForMonth(withPurchase, catBudget, monthKey, category, today);

  const forecastBefore = calculateMonthEndForecast(transactions, subscriptions, budgets, today);
  const forecastAfter = calculateMonthEndForecast(withPurchase, subscriptions, budgets, today);

  let verdict: 'safe' | 'caution' | 'risk' = 'safe';
  let explanation = 'Fits comfortably inside your category cap and month-end pace.';

  const overallAfter = evaluateBudgetForMonth(
    withPurchase,
    budgets.overallMonthlyPaise,
    monthKey,
    undefined,
    today
  );

  if (
    overallAfter.status === 'exceeded' ||
    catAfter.status === 'exceeded' ||
    (safeAfter.cautiousRemainingPaise !== null && safeAfter.cautiousRemainingPaise < 0)
  ) {
    verdict = 'risk';
    if (catAfter.status === 'exceeded') {
      explanation = `This purchase pushes your ${category} budget over 100% and reduces next month's carry-over.`;
    } else if (safeAfter.cautiousRemainingPaise !== null && safeAfter.cautiousRemainingPaise < 0) {
      explanation = 'This purchase leaves insufficient room for upcoming subscription renewals due this month.';
    } else {
      explanation = 'This purchase exceeds your total available monthly budget.';
    }
  } else if (
    catAfter.status === 'warning' ||
    overallAfter.status === 'warning' ||
    forecastAfter.isEarlyOverspendWarning
  ) {
    verdict = 'caution';
    if (catAfter.status === 'warning') {
      explanation = `This pushes ${category} into the 80%+ warning zone. Proceed if planned.`;
    } else {
      explanation = 'Your projected month-end spend will trend above budget if this daily pace continues.';
    }
  }

  return {
    amountPaise,
    category,
    beforeSafeDailyPaise: safeBefore.dailyPaise,
    afterSafeDailyPaise: safeAfter.dailyPaise,
    beforeCautiousDailyPaise: safeBefore.cautiousDailyPaise,
    afterCautiousDailyPaise: safeAfter.cautiousDailyPaise,
    categoryBeforePct: catBefore.percentUsed !== null ? Math.round(catBefore.percentUsed) : null,
    categoryAfterPct: catAfter.percentUsed !== null ? Math.round(catAfter.percentUsed) : null,
    categoryStatusBefore: catBefore.status,
    categoryStatusAfter: catAfter.status,
    forecastBeforePaise: forecastBefore.projectedTotalPaise,
    forecastAfterPaise: forecastAfter.projectedTotalPaise,
    availableOverallBudgetPaise: forecastAfter.availableBudgetPaise,
    nextMonthCarryOverDeltaPaise: -amountPaise,
    verdict,
    explanation,
  };
}

// ---------------------------------------------------------------------------
// 4. SUBSCRIPTION WASTE ANALYZER + .ICS CALENDAR EXPORT
// ---------------------------------------------------------------------------

export interface SubscriptionWasteReport {
  activeAnnualPaise: number;
  pausedAnnualSavingsPaise: number;
  duplicateCategories: Array<{
    category: ExpenseCategory;
    count: number;
    totalMonthlyPaise: number;
    names: string[];
  }>;
  monthlyToYearlyPotentialPaise: number; // ~15% illustrative annual billing discount estimate
  perSubAnnual: Record<string, number>;
}

export function analyzeSubscriptionWaste(subscriptions: Subscription[]): SubscriptionWasteReport {
  let activeAnnualPaise = 0;
  let pausedAnnualSavingsPaise = 0;
  let activeMonthlyOnlyAnnualPaise = 0;
  const perSubAnnual: Record<string, number> = {};
  const byCategory = new Map<ExpenseCategory, { count: number; totalMonthlyPaise: number; names: string[] }>();

  for (const sub of subscriptions) {
    const annual = sub.cycle === 'monthly' ? sub.amountPaise * 12 : sub.amountPaise;
    const monthly = sub.cycle === 'monthly' ? sub.amountPaise : Math.round(sub.amountPaise / 12);
    perSubAnnual[sub.id] = annual;

    if (sub.status === 'active') {
      activeAnnualPaise += annual;
      if (sub.cycle === 'monthly') {
        activeMonthlyOnlyAnnualPaise += annual;
      }
      const existing = byCategory.get(sub.category) ?? { count: 0, totalMonthlyPaise: 0, names: [] };
      existing.count += 1;
      existing.totalMonthlyPaise += monthly;
      existing.names.push(sub.name);
      byCategory.set(sub.category, existing);
    } else {
      pausedAnnualSavingsPaise += annual;
    }
  }

  const duplicateCategories = Array.from(byCategory.entries())
    .filter(([, v]) => v.count >= 2)
    .map(([category, v]) => ({
      category,
      count: v.count,
      totalMonthlyPaise: v.totalMonthlyPaise,
      names: v.names,
    }))
    .sort((a, b) => b.totalMonthlyPaise - a.totalMonthlyPaise);

  return {
    activeAnnualPaise,
    pausedAnnualSavingsPaise,
    duplicateCategories,
    monthlyToYearlyPotentialPaise: Math.round(activeMonthlyOnlyAnnualPaise * 0.15),
    perSubAnnual,
  };
}

function escapeIcsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function toIcsDate(dateStr: string): string {
  return dateStr.replace(/-/g, '');
}

/**
 * Generates an RFC-5545 compliant .ics calendar file containing active subscription
 * renewals and unpaid bills with 3-day-prior VALARM reminders.
 */
export function generateRenewalsIcs(
  subscriptions: Subscription[],
  bills: Bill[] = []
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PACE Financial Platform//Renewal Radar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:PACE Renewals & Bills',
  ];

  const dtStamp = '20260615T090000Z';

  for (const sub of subscriptions) {
    if (sub.status !== 'active') continue;
    const start = toIcsDate(sub.nextRenewalDate);
    const end = toIcsDate(addDays(sub.nextRenewalDate, 1));
    const rupees = (sub.amountPaise / 100).toFixed(sub.amountPaise % 100 === 0 ? 0 : 2);
    lines.push(
      'BEGIN:VEVENT',
      `UID:pace-sub-${sub.id}@pace.local`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${escapeIcsText(`PACE Renewal: ${sub.name} (INR ${rupees})`)}`,
      `DESCRIPTION:${escapeIcsText(`${sub.cycle.toUpperCase()} subscription in ${sub.category}. Managed via PACE.`)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-P3D',
      `DESCRIPTION:${escapeIcsText(`${sub.name} renews in 3 days (INR ${rupees})`)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  for (const bill of bills) {
    if (bill.status !== 'unpaid') continue;
    const start = toIcsDate(bill.dueDate);
    const end = toIcsDate(addDays(bill.dueDate, 1));
    const rupees = (bill.amountPaise / 100).toFixed(bill.amountPaise % 100 === 0 ? 0 : 2);
    lines.push(
      'BEGIN:VEVENT',
      `UID:pace-bill-${bill.id}@pace.local`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${escapeIcsText(`PACE Bill Due: ${bill.name} (INR ${rupees})`)}`,
      `DESCRIPTION:${escapeIcsText(`${bill.category} bill${bill.note ? ` — ${bill.note}` : ''}`)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-P3D',
      `DESCRIPTION:${escapeIcsText(`${bill.name} is due in 3 days (INR ${rupees})`)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

// ---------------------------------------------------------------------------
// 5. RECURRING EXPENSE AUTO-DETECTOR
// ---------------------------------------------------------------------------

export interface DetectedSubscriptionCandidate {
  key: string;
  suggestedName: string;
  category: ExpenseCategory;
  averageAmountPaise: number;
  occurrences: number;
  lastDate: string;
}

export function detectPotentialSubscriptions(
  transactions: Transaction[],
  existingSubscriptions: Subscription[]
): DetectedSubscriptionCandidate[] {
  const existingNames = existingSubscriptions.map((s) => s.name.toLowerCase());
  const groups = new Map<
    string,
    {
      name: string;
      category: ExpenseCategory;
      months: Set<string>;
      amounts: number[];
      lastDate: string;
    }
  >();

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (tx.linkedSubscriptionId) continue;
    const trimmed = tx.note.trim();
    if (!trimmed || trimmed.length < 3) continue;
    const norm = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!norm) continue;
    // Skip if already tracked by an active/paused subscription name
    if (existingNames.some((en) => norm.includes(en) || en.includes(norm))) continue;
    // Skip rent/salary-like very large leases that aren't subscriptions
    if (tx.category === 'Rent') continue;

    const key = `${tx.category}::${norm}`;
    const existing = groups.get(key) ?? {
      name: trimmed,
      category: tx.category as ExpenseCategory,
      months: new Set<string>(),
      amounts: [],
      lastDate: tx.date,
    };
    existing.months.add(getMonthKey(tx.date));
    existing.amounts.push(tx.amountPaise);
    if (tx.date > existing.lastDate) existing.lastDate = tx.date;
    groups.set(key, existing);
  }

  const candidates: DetectedSubscriptionCandidate[] = [];
  for (const [key, g] of groups.entries()) {
    if (g.months.size < 2) continue;
    const avg = Math.round(g.amounts.reduce((a, b) => a + b, 0) / g.amounts.length);
    const consistent = g.amounts.every((amt) => Math.abs(amt - avg) <= avg * 0.15);
    if (!consistent) continue;
    candidates.push({
      key,
      suggestedName: g.name,
      category: g.category,
      averageAmountPaise: avg,
      occurrences: g.months.size,
      lastDate: g.lastDate,
    });
  }

  return candidates.sort((a, b) => b.occurrences - a.occurrences || b.averageAmountPaise - a.averageAmountPaise).slice(0, 3);
}

// ---------------------------------------------------------------------------
// 6. NICE ROUNDED CHART Y-AXIS TICKS HELPER
// ---------------------------------------------------------------------------

/**
 * Computes a clean, human-friendly upper axis bound (e.g. ₹25k, ₹50k, ₹1L, ₹5L)
 * so chart Y-axis labels are crisp multiples rather than awkward fractions like ₹93.5k.
 */
export function computeNiceMaxTick(maxPaise: number): number {
  const maxRupees = Math.max(1000, maxPaise / 100);
  const niceSteps = [
    1_000, 2_000, 5_000, 10_000, 20_000, 25_000, 50_000, 100_000,
    120_000, 150_000, 200_000, 250_000, 500_000, 1_000_000, 2_000_000, 5_000_000,
  ];
  for (const step of niceSteps) {
    if (maxRupees <= step) return step * 100;
  }
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxRupees)));
  const ceiling = Math.ceil(maxRupees / magnitude) * magnitude;
  return ceiling * 100;
}
