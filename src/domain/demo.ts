import type { BudgetsConfig, Subscription, Transaction } from './types';
import {
  addDays,
  addMonthsToMonthKey,
  daysInMonth,
  formatDateParts,
  getMonthKey,
  parseDateParts,
  parseMonthKey,
} from './dates';
import { rupeesToPaise } from './money';

export interface DemoDataset {
  transactions: Transaction[];
  subscriptions: Subscription[];
  budgets: BudgetsConfig;
}

function dateInMonth(monthKey: string, desiredDay: number, maxDay?: number): string {
  const parsed = parseMonthKey(monthKey)!;
  const limit = Math.min(daysInMonth(parsed.year, parsed.month), maxDay ?? 31);
  const day = Math.max(1, Math.min(desiredDay, limit));
  return formatDateParts(parsed.year, parsed.month, day);
}

/**
 * Generates deterministic, coherent 6-month demo data relative to `today`.
 * Uses stable IDs so loading twice never duplicates anything.
 *
 * Designed invariants for judges:
 * - 6 months of income & expense history across all 6 expense categories (fills 6-month chart)
 * - Overall budget carry-over demonstrates positive -> negative -> positive transitions
 * - Food budget in warning (>= 80% and < 100%) + clear +32% MoM increase insight
 * - Shopping budget exceeded (>= 100%)
 * - All other categories healthy so Overview highlights 1 Exceeded + 1 Warning cleanly
 * - Monthly & yearly subscriptions, active & paused, overdue + due within 7 days + upcoming
 */
export function buildDemoDataset(today: string): DemoDataset {
  const todayParts = parseDateParts(today) ?? { year: 2026, month: 6, day: 15 };
  const m0 = getMonthKey(today);
  const m1 = addMonthsToMonthKey(m0, -1);
  const m2 = addMonthsToMonthKey(m0, -2);
  const m3 = addMonthsToMonthKey(m0, -3);
  const m4 = addMonthsToMonthKey(m0, -4);
  const m5 = addMonthsToMonthKey(m0, -5);
  const maxDayM0 = todayParts.day;

  const budgets: BudgetsConfig = {
    overallMonthlyPaise: rupeesToPaise(55_000),
    categories: {
      Food: rupeesToPaise(10_000),
      Travel: rupeesToPaise(6_000),
      Rent: rupeesToPaise(20_000),
      Shopping: rupeesToPaise(6_000),
      Bills: rupeesToPaise(5_000),
      Other: rupeesToPaise(8_000),
    },
  };

  const tx = (
    id: string,
    date: string,
    type: 'expense' | 'income',
    category: Transaction['category'],
    rupees: number,
    note: string,
    recurring = false
  ): Transaction => ({
    id: `demo-tx-${id}`,
    date,
    type,
    category,
    amountPaise: rupeesToPaise(rupees),
    note,
    recurring,
  });

  // Carry-over budget math (Overall monthly budget = 55,000):
  // m5 spent = 55,000 -> closing 0
  // m4 spent = 55,000 -> closing 0
  // m3 spent = 51,000 -> closing +4,000
  // m2 spent = 60,500 -> closing -1,500 (negative carry-over!)
  // m1 spent = 50,500 -> closing +3,000 (recovered positive carry-over!)
  // m0 available = 58,000, spent = 39,900 -> remaining 18,100
  //
  // Category carry-over math entering m0:
  // Food (10k/mo): m5=10k, m4=10k, m3=10k, m2=13.5k, m1=6.5k -> opening m0 = 0; m0 spent = 8,600 (86% WARNING, +32% vs m1!)
  // Shopping (6k/mo): m5..m1 = 6k each -> opening m0 = 0; m0 spent = 6,850 (114% EXCEEDED!)
  // Rent (20k/mo): 18k each month -> healthy positive carry-over
  // Travel (6k/mo): m5=6k, m4=6k, m3=5k, m2=9k, m1=4k -> opening m0 = 0; m0 spent = 2,850 (48% OK)
  // Bills (5k/mo): m5=5k, m4=5k, m3=4.8k, m2=4.5k, m1=4.6k -> healthy positive carry-over
  // Other (8k/mo): m5=10k? No: m5=8k, m4=8k, m3=7.2k, m2=9.5k, m1=7.4k -> opening m0 = -0.1k -> avail 7.9k; m0 spent = 1,150 (15% OK)
  // Let's verify exact monthly totals:
  // m5: 18k + 10k + 6k + 6k + 5k + 10k? Wait: 18+10+6+6+5+10 = 55k (Other=10k -> -2k)
  // Let's keep m5 & m4 Other = 8k, Rent = 20k? Wait Rent=18k -> 18+10+6+6+5+8 = 53k -> +2k each month.
  // Even cleaner: set Rent=18k, Food=10k, Travel=6k, Shopping=6k, Bills=5k, Other=10k? No, set Other budget = 8,000 and Travel budget = 6,000, Rent budget = 18,000 (exact rent), Bills = 5,000:
  // Sum of category budgets = 10 + 6 + 18 + 6 + 5 + 10? Let's check:
  // Rent=20k (spend 18k/mo in m5..m0 -> +2k/mo surplus)
  // Wait let's sum m5 & m4 exactly to 55,000 while keeping every category healthy:
  // m5: Rent 18,000 + Food 10,000 + Travel 6,000 + Shopping 6,000 + Bills 5,000 + Other 10,000 = 55,000
  // m4: Rent 18,000 + Food 10,000 + Travel 6,000 + Shopping 6,000 + Bills 5,000 + Other 10,000 = 55,000
  // m3: Rent 18,000 + Food 10,000 + Travel 5,000 + Shopping 6,000 + Bills 4,800 + Other 7,200 = 51,000 (+4,000)
  // m2: Rent 18,000 + Food 13,500 + Travel 9,000 + Shopping 6,000 + Bills 4,500 + Other 9,500 = 60,500 (-1,500)
  // m1: Rent 18,000 + Food 6,500 + Travel 4,000 + Shopping 6,000 + Bills 4,600 + Other 11,400? Wait: 18+6.5+4+6+4.6 = 39.1 -> Other=11,400 -> 50,500 (+3,000)
  // Check Other budget = 10,000/mo! Total Other m5..m1 = 10 + 10 + 7.2 + 9.5 + 11.4 = 48.1k vs 50k budget -> opening m0 = +1,900 -> available 11,900 -> m0 spent 1,150 (10% OK!).
  // Check Travel budget = 6,000/mo! Total Travel m5..m1 = 6 + 6 + 5 + 9 + 4 = 30k vs 30k budget -> opening m0 = 0 -> available 6,000 -> m0 spent 2,850 (48% OK!).
  // Check Bills budget = 5,000/mo! Total Bills m5..m1 = 5 + 5 + 4.8 + 4.5 + 4.6 = 23.9k vs 25k -> opening +1,100 -> available 6,100 -> m0 spent 2,450 (40% OK!).
  // Check Rent budget = 20,000/mo! m0 spent 18,000 -> healthy!
  // Check Food budget = 10,000/mo! Total Food m5..m1 = 10 + 10 + 10 + 13.5 + 6.5 = 50k vs 50k -> opening 0 -> available 10,000 -> m0 spent 8,600 (86% WARNING! +32% vs m1!).
  // Check Shopping budget = 6,000/mo! Total Shopping m5..m1 = 30k vs 30k -> opening 0 -> available 6,000 -> m0 spent 6,850 (114% EXCEEDED!).
  budgets.categories.Other = rupeesToPaise(10_000);

  const transactions: Transaction[] = [
    // --- Month -5 (m5): Income 78,000 | Expense 55,000 (closing 0) ---
    tx('m5-inc-1', dateInMonth(m5, 1), 'income', 'Income', 78_000, 'Monthly salary credit', true),
    tx('m5-rent', dateInMonth(m5, 2), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
    tx('m5-food', dateInMonth(m5, 12), 'expense', 'Food', 10_000, 'Groceries & dining out'),
    tx('m5-travel', dateInMonth(m5, 14), 'expense', 'Travel', 6_000, 'Cab commute & metro pass'),
    tx('m5-shop', dateInMonth(m5, 17), 'expense', 'Shopping', 6_000, 'Seasonal wardrobe refresh'),
    tx('m5-bills', dateInMonth(m5, 7), 'expense', 'Bills', 5_000, 'Electricity, gas & broadband', true),
    tx('m5-other', dateInMonth(m5, 22), 'expense', 'Other', 10_000, 'Preventive health checkup & books'),

    // --- Month -4 (m4): Income 80,000 | Expense 55,000 (closing 0) ---
    tx('m4-inc-1', dateInMonth(m4, 1), 'income', 'Income', 80_000, 'Monthly salary credit', true),
    tx('m4-rent', dateInMonth(m4, 2), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
    tx('m4-food', dateInMonth(m4, 11), 'expense', 'Food', 10_000, 'Supermarket & weekend cafes'),
    tx('m4-travel', dateInMonth(m4, 15), 'expense', 'Travel', 6_000, 'Weekend road trip fuel & tolls'),
    tx('m4-shop', dateInMonth(m4, 18), 'expense', 'Shopping', 6_000, 'Mechanical keyboard & mouse pad'),
    tx('m4-bills', dateInMonth(m4, 7), 'expense', 'Bills', 5_000, 'Power, mobile & fiber internet', true),
    tx('m4-other', dateInMonth(m4, 24), 'expense', 'Other', 10_000, 'Home water purifier annual service'),

    // --- Month -3 (m3): Income 82,000 | Expense 51,000 (closing +4,000) ---
    tx('m3-inc-1', dateInMonth(m3, 1), 'income', 'Income', 82_000, 'Monthly salary credit', true),
    tx('m3-rent', dateInMonth(m3, 2), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
    tx('m3-food-1', dateInMonth(m3, 8), 'expense', 'Food', 5_400, 'Monthly groceries & fresh produce'),
    tx('m3-food-2', dateInMonth(m3, 19), 'expense', 'Food', 4_600, 'Weekend dining & cafes'),
    tx('m3-travel', dateInMonth(m3, 12), 'expense', 'Travel', 5_000, 'Metro card & airport cabs'),
    tx('m3-shop', dateInMonth(m3, 16), 'expense', 'Shopping', 6_000, 'Workwear shirts & accessories'),
    tx('m3-bills', dateInMonth(m3, 7), 'expense', 'Bills', 4_800, 'Electricity, gas & fiber internet', true),
    tx('m3-other', dateInMonth(m3, 23), 'expense', 'Other', 7_200, 'Dental checkup & online courses'),

    // --- Month -2 (m2): Income 88,500 | Expense 60,500 (closing -1,500 negative carry-over!) ---
    tx('m2-inc-1', dateInMonth(m2, 1), 'income', 'Income', 82_000, 'Monthly salary credit', true),
    tx('m2-inc-2', dateInMonth(m2, 14), 'income', 'Income', 6_500, 'UI design advisory payout'),
    tx('m2-rent', dateInMonth(m2, 2), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
    tx('m2-food-1', dateInMonth(m2, 9), 'expense', 'Food', 7_200, 'Groceries & family dinner hosting'),
    tx('m2-food-2', dateInMonth(m2, 21), 'expense', 'Food', 6_300, 'Restaurants & food delivery'),
    tx('m2-travel', dateInMonth(m2, 15), 'expense', 'Travel', 9_000, 'Return flight to Jaipur'),
    tx('m2-shop', dateInMonth(m2, 18), 'expense', 'Shopping', 6_000, 'Noise-cancelling earbuds'),
    tx('m2-bills', dateInMonth(m2, 7), 'expense', 'Bills', 4_500, 'Utility bills & broadband', true),
    tx('m2-other', dateInMonth(m2, 24), 'expense', 'Other', 9_500, 'Home ergonomics chair & tools'),

    // --- Month -1 (m1): Income 85,000 | Expense 50,500 (closing +3,000 recovered!) ---
    tx('m1-inc-1', dateInMonth(m1, 1), 'income', 'Income', 85_000, 'Monthly salary credit', true),
    tx('m1-rent', dateInMonth(m1, 2), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
    tx('m1-food-1', dateInMonth(m1, 6), 'expense', 'Food', 3_900, 'Supermarket & organic vegetables'),
    tx('m1-food-2', dateInMonth(m1, 18), 'expense', 'Food', 2_600, 'Coffee & weekday lunches'),
    tx('m1-travel', dateInMonth(m1, 11), 'expense', 'Travel', 4_000, 'Fuel & intercity cab'),
    tx('m1-shop', dateInMonth(m1, 15), 'expense', 'Shopping', 6_000, 'Kitchen blender & glassware'),
    tx('m1-bills', dateInMonth(m1, 7), 'expense', 'Bills', 4_600, 'Power bill, mobile & fiber', true),
    tx('m1-other', dateInMonth(m1, 22), 'expense', 'Other', 11_400, 'Health insurance top-up & gifts'),

    // --- Current Month (m0): Income 93,500 | Expense 39,900 ---
    tx('m0-inc-1', dateInMonth(m0, 1, maxDayM0), 'income', 'Income', 85_000, 'Monthly salary credit', true),
    tx('m0-inc-2', dateInMonth(m0, Math.max(1, Math.min(8, maxDayM0)), maxDayM0), 'income', 'Income', 8_500, 'Freelance workshop honorarium'),
    tx('m0-rent', dateInMonth(m0, 1, maxDayM0), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
    tx('m0-bills-1', dateInMonth(m0, Math.min(3, maxDayM0), maxDayM0), 'expense', 'Bills', 1_179, 'JioFiber 300Mbps broadband', true),
    tx('m0-bills-2', dateInMonth(m0, Math.min(5, maxDayM0), maxDayM0), 'expense', 'Bills', 1_271, 'BESCOM electricity bill'),
    tx('m0-food-1', dateInMonth(m0, Math.min(4, maxDayM0), maxDayM0), 'expense', 'Food', 3_450, 'Blinkit weekly groceries'),
    tx('m0-food-2', dateInMonth(m0, Math.min(9, maxDayM0), maxDayM0), 'expense', 'Food', 2_750, 'Dinner at Toit with friends'),
    tx('m0-food-3', dateInMonth(m0, Math.min(12, maxDayM0), maxDayM0), 'expense', 'Food', 2_400, 'Blue Tokai coffee & Swiggy lunches'),
    tx('m0-shop-1', dateInMonth(m0, Math.min(6, maxDayM0), maxDayM0), 'expense', 'Shopping', 4_950, 'Asics running shoes'),
    tx('m0-shop-2', dateInMonth(m0, Math.min(11, maxDayM0), maxDayM0), 'expense', 'Shopping', 1_900, 'Desk lamp & cable organizer'),
    tx('m0-travel-1', dateInMonth(m0, Math.min(7, maxDayM0), maxDayM0), 'expense', 'Travel', 1_650, 'Uber rides & airport shuttle'),
    tx('m0-travel-2', dateInMonth(m0, Math.min(13, maxDayM0), maxDayM0), 'expense', 'Travel', 1_200, 'Namma Metro smart card top-up'),
    tx('m0-other-1', dateInMonth(m0, Math.min(10, maxDayM0), maxDayM0), 'expense', 'Other', 1_150, 'Pharmacy & paperback books'),
  ];

  const renewalSoon = addDays(today, 3);
  const renewalOverdue = addDays(today, -2);
  const renewalWeekEnd = addDays(today, 6);
  const renewalLater = addDays(today, 14);
  const renewalYearly = addDays(today, 45);
  const renewalPaused = addDays(today, 10);

  const subscriptions: Subscription[] = [
    {
      id: 'demo-sub-netflix',
      name: 'Netflix Premium',
      amountPaise: rupeesToPaise(649),
      cycle: 'monthly',
      category: 'Bills',
      nextRenewalDate: renewalSoon,
      billingDay: parseDateParts(renewalSoon)?.day ?? 15,
      status: 'active',
      paidRenewalDates: [],
    },
    {
      id: 'demo-sub-spotify',
      name: 'Spotify Duo',
      amountPaise: rupeesToPaise(149),
      cycle: 'monthly',
      category: 'Other',
      nextRenewalDate: renewalOverdue,
      billingDay: parseDateParts(renewalOverdue)?.day ?? 10,
      status: 'active',
      paidRenewalDates: [],
    },
    {
      id: 'demo-sub-youtube',
      name: 'YouTube Premium',
      amountPaise: rupeesToPaise(149),
      cycle: 'monthly',
      category: 'Bills',
      nextRenewalDate: renewalWeekEnd,
      billingDay: parseDateParts(renewalWeekEnd)?.day ?? 18,
      status: 'active',
      paidRenewalDates: [],
    },
    {
      id: 'demo-sub-icloud',
      name: 'iCloud+ 200GB',
      amountPaise: rupeesToPaise(219),
      cycle: 'monthly',
      category: 'Bills',
      nextRenewalDate: renewalLater,
      billingDay: parseDateParts(renewalLater)?.day ?? 25,
      status: 'active',
      paidRenewalDates: [],
    },
    {
      id: 'demo-sub-prime',
      name: 'Amazon Prime',
      amountPaise: rupeesToPaise(1_499),
      cycle: 'yearly',
      category: 'Shopping',
      nextRenewalDate: renewalYearly,
      billingDay: parseDateParts(renewalYearly)?.day ?? 12,
      status: 'active',
      paidRenewalDates: [],
    },
    {
      id: 'demo-sub-cult',
      name: 'Cult.fit Pro Pass',
      amountPaise: rupeesToPaise(1_899),
      cycle: 'monthly',
      category: 'Other',
      nextRenewalDate: renewalPaused,
      billingDay: parseDateParts(renewalPaused)?.day ?? 20,
      status: 'paused',
      paidRenewalDates: [],
    },
  ];

  return {
    transactions,
    subscriptions,
    budgets,
  };
}

export function mergeDemoDataset(
  existing: {
    transactions: Transaction[];
    subscriptions: Subscription[];
    budgets: BudgetsConfig;
  },
  today: string
): DemoDataset {
  const demo = buildDemoDataset(today);

  const nonDemoTransactions = existing.transactions.filter((t) => !t.id.startsWith('demo-tx-'));
  const nonDemoSubscriptions = existing.subscriptions.filter((s) => !s.id.startsWith('demo-sub-'));

  return {
    transactions: [...demo.transactions, ...nonDemoTransactions],
    subscriptions: [...demo.subscriptions, ...nonDemoSubscriptions],
    budgets: demo.budgets,
  };
}
