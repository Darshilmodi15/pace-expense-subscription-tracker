import type {
  Account,
  Bill,
  BudgetsConfig,
  BusinessWorkspaceState,
  SavingsGoal,
  Subscription,
  Transaction,
} from './types';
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
  accounts: Account[];
  savingsGoals: SavingsGoal[];
  bills: Bill[];
  business: BusinessWorkspaceState;
}

export type DemoScenarioPreset =
  | 'healthy'
  | 'overspend'
  | 'renewal_storm'
  | 'empty'
  | 'business_approvals';

function dateInMonth(monthKey: string, desiredDay: number, maxDay?: number): string {
  const parsed = parseMonthKey(monthKey)!;
  const limit = Math.min(daysInMonth(parsed.year, parsed.month), maxDay ?? 31);
  const day = Math.max(1, Math.min(desiredDay, limit));
  return formatDateParts(parsed.year, parsed.month, day);
}

function computeDemoAccountClosingBalance(
  account: Account,
  transactions: Transaction[]
): number {
  let balance = account.openingBalancePaise;
  for (const tx of transactions) {
    if ((tx.workspace ?? 'personal') !== account.workspace) continue;
    if (tx.type === 'income' && tx.accountId === account.id) {
      balance += tx.amountPaise;
    } else if (tx.type === 'expense' && tx.accountId === account.id) {
      balance -= tx.amountPaise;
    } else if (tx.type === 'transfer') {
      if (tx.accountId === account.id) balance -= tx.amountPaise;
      if (tx.transferToAccountId === account.id) balance += tx.amountPaise;
    }
  }
  return balance;
}

/**
 * Generates deterministic, coherent 6-month personal + business demo data relative to `today`.
 * Uses stable IDs so loading twice never duplicates anything.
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
  const isVeryEarlyMonth = todayParts.day <= 3;

  // Categories sum cleanly to overallMonthlyPaise (55,000)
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

  const accounts: Account[] = [
    {
      id: 'demo-acc-hdfc',
      name: 'HDFC Preferred Savings',
      kind: 'bank',
      institution: 'HDFC Bank',
      openingBalancePaise: rupeesToPaise(145_000),
      workspace: 'personal',
      lastReconciledDate: dateInMonth(m1, 28),
    },
    {
      id: 'demo-acc-cash',
      name: 'Daily Cash Wallet',
      kind: 'cash',
      institution: 'Cash on Hand',
      openingBalancePaise: rupeesToPaise(28_000),
      workspace: 'personal',
    },
    {
      id: 'demo-acc-icici-cc',
      name: 'ICICI Coral Credit Card',
      kind: 'credit_card',
      institution: 'ICICI Bank',
      openingBalancePaise: rupeesToPaise(-4_200),
      workspace: 'personal',
    },
    {
      id: 'demo-acc-biz-current',
      name: 'Kotak Operating Current',
      kind: 'bank',
      institution: 'Kotak Mahindra Bank',
      openingBalancePaise: rupeesToPaise(640_000),
      workspace: 'business',
      lastReconciledDate: dateInMonth(m1, 28),
    },
    {
      id: 'demo-acc-biz-card',
      name: 'Corporate Expense Card',
      kind: 'credit_card',
      institution: 'HDFC Corporate',
      openingBalancePaise: rupeesToPaise(-18_500),
      workspace: 'business',
    },
  ];

  const tx = (
    id: string,
    date: string,
    type: 'expense' | 'income',
    category: Transaction['category'],
    rupees: number,
    note: string,
    recurring = false,
    accountId = 'demo-acc-hdfc'
  ): Transaction => ({
    id: `demo-tx-${id}`,
    date,
    type,
    category,
    amountPaise: rupeesToPaise(rupees),
    note,
    recurring,
    workspace: 'personal',
    accountId,
  });

  const bizTx = (
    id: string,
    date: string,
    type: 'expense' | 'income',
    category: Transaction['category'],
    rupees: number,
    note: string,
    recurring = false,
    accountId = 'demo-acc-biz-current'
  ): Transaction => ({
    id: `demo-biz-tx-${id}`,
    date,
    type,
    category,
    amountPaise: rupeesToPaise(rupees),
    note,
    recurring,
    workspace: 'business',
    accountId,
  });

  // Current month personal transactions — keep realistic on Days 1-3 so Day-1 forecast doesn't explode 31x
  const currentMonthPersonalTxs: Transaction[] = isVeryEarlyMonth
    ? [
        tx('m0-inc-1', dateInMonth(m0, 1, maxDayM0), 'income', 'Income', 85_000, 'Monthly salary credit', true),
        tx('m0-rent', dateInMonth(m0, 1, maxDayM0), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
        tx('m0-bills-1', dateInMonth(m0, Math.min(2, maxDayM0), maxDayM0), 'expense', 'Bills', 1_179, 'JioFiber 300Mbps broadband', true),
        tx('m0-food-1', dateInMonth(m0, Math.min(2, maxDayM0), maxDayM0), 'expense', 'Food', 780, 'Blinkit morning groceries'),
        tx('m0-travel-1', dateInMonth(m0, Math.min(3, maxDayM0), maxDayM0), 'expense', 'Travel', 420, 'Namma Metro & auto commute', false, 'demo-acc-cash'),
      ]
    : [
        tx('m0-inc-1', dateInMonth(m0, 1, maxDayM0), 'income', 'Income', 85_000, 'Monthly salary credit', true),
        tx('m0-inc-2', dateInMonth(m0, Math.max(1, Math.min(8, maxDayM0)), maxDayM0), 'income', 'Income', 8_500, 'Freelance workshop honorarium'),
        tx('m0-rent', dateInMonth(m0, 1, maxDayM0), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
        tx('m0-bills-1', dateInMonth(m0, Math.min(3, maxDayM0), maxDayM0), 'expense', 'Bills', 1_179, 'JioFiber 300Mbps broadband', true),
        tx('m0-bills-2', dateInMonth(m0, Math.min(5, maxDayM0), maxDayM0), 'expense', 'Bills', 1_271, 'BESCOM electricity bill'),
        tx('m0-food-1', dateInMonth(m0, Math.min(4, maxDayM0), maxDayM0), 'expense', 'Food', 3_450, 'Blinkit weekly groceries'),
        tx('m0-food-2', dateInMonth(m0, Math.min(9, maxDayM0), maxDayM0), 'expense', 'Food', 2_750, 'Dinner at Toit with friends', false, 'demo-acc-icici-cc'),
        tx('m0-food-3', dateInMonth(m0, Math.min(12, maxDayM0), maxDayM0), 'expense', 'Food', 2_400, 'Blue Tokai coffee & Swiggy lunches', false, 'demo-acc-cash'),
        tx('m0-shop-1', dateInMonth(m0, Math.min(6, maxDayM0), maxDayM0), 'expense', 'Shopping', 4_950, 'Asics running shoes', false, 'demo-acc-icici-cc'),
        tx('m0-shop-2', dateInMonth(m0, Math.min(11, maxDayM0), maxDayM0), 'expense', 'Shopping', 1_900, 'Desk lamp & cable organizer', false, 'demo-acc-icici-cc'),
        tx('m0-travel-1', dateInMonth(m0, Math.min(7, maxDayM0), maxDayM0), 'expense', 'Travel', 1_650, 'Uber rides & airport shuttle'),
        tx('m0-travel-2', dateInMonth(m0, Math.min(13, maxDayM0), maxDayM0), 'expense', 'Travel', 1_200, 'Namma Metro smart card top-up', false, 'demo-acc-cash'),
        tx('m0-other-1', dateInMonth(m0, Math.min(10, maxDayM0), maxDayM0), 'expense', 'Other', 1_150, 'Pharmacy & paperback books'),
        {
          id: 'demo-tx-m0-xfer-1',
          date: dateInMonth(m0, Math.min(5, maxDayM0), maxDayM0),
          type: 'transfer',
          category: 'Transfer',
          amountPaise: rupeesToPaise(8_000),
          note: 'Credit card mid-month settlement',
          recurring: false,
          workspace: 'personal',
          accountId: 'demo-acc-hdfc',
          transferToAccountId: 'demo-acc-icici-cc',
        },
      ];

  const transactions: Transaction[] = [
    // --- Month -5 (m5): Income 78,000 | Expense 55,000 (closing 0) ---
    tx('m5-inc-1', dateInMonth(m5, 1), 'income', 'Income', 78_000, 'Monthly salary credit', true),
    tx('m5-rent', dateInMonth(m5, 2), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
    tx('m5-food', dateInMonth(m5, 12), 'expense', 'Food', 10_000, 'Groceries & dining out'),
    tx('m5-travel', dateInMonth(m5, 14), 'expense', 'Travel', 6_000, 'Cab commute & metro pass', false, 'demo-acc-cash'),
    tx('m5-shop', dateInMonth(m5, 17), 'expense', 'Shopping', 6_000, 'Seasonal wardrobe refresh', false, 'demo-acc-icici-cc'),
    tx('m5-bills', dateInMonth(m5, 7), 'expense', 'Bills', 5_000, 'Electricity, gas & broadband', true),
    tx('m5-other', dateInMonth(m5, 22), 'expense', 'Other', 10_000, 'Preventive health checkup & books'),

    // --- Month -4 (m4): Income 80,000 | Expense 55,000 (closing 0) ---
    tx('m4-inc-1', dateInMonth(m4, 1), 'income', 'Income', 80_000, 'Monthly salary credit', true),
    tx('m4-rent', dateInMonth(m4, 2), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
    tx('m4-food', dateInMonth(m4, 11), 'expense', 'Food', 10_000, 'Supermarket & weekend cafes'),
    tx('m4-travel', dateInMonth(m4, 15), 'expense', 'Travel', 6_000, 'Weekend road trip fuel & tolls'),
    tx('m4-shop', dateInMonth(m4, 18), 'expense', 'Shopping', 6_000, 'Mechanical keyboard & mouse pad', false, 'demo-acc-icici-cc'),
    tx('m4-bills', dateInMonth(m4, 7), 'expense', 'Bills', 5_000, 'Power, mobile & fiber internet', true),
    tx('m4-other', dateInMonth(m4, 24), 'expense', 'Other', 10_000, 'Home water purifier annual service'),

    // --- Month -3 (m3): Income 82,000 | Expense 51,000 (closing +4,000) ---
    tx('m3-inc-1', dateInMonth(m3, 1), 'income', 'Income', 82_000, 'Monthly salary credit', true),
    tx('m3-rent', dateInMonth(m3, 2), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
    tx('m3-food-1', dateInMonth(m3, 8), 'expense', 'Food', 5_400, 'Monthly groceries & fresh produce'),
    tx('m3-food-2', dateInMonth(m3, 19), 'expense', 'Food', 4_600, 'Weekend dining & cafes'),
    tx('m3-travel', dateInMonth(m3, 12), 'expense', 'Travel', 5_000, 'Metro card & airport cabs', false, 'demo-acc-cash'),
    tx('m3-shop', dateInMonth(m3, 16), 'expense', 'Shopping', 6_000, 'Workwear shirts & accessories', false, 'demo-acc-icici-cc'),
    tx('m3-bills', dateInMonth(m3, 7), 'expense', 'Bills', 4_800, 'Electricity, gas & fiber internet', true),
    tx('m3-other', dateInMonth(m3, 23), 'expense', 'Other', 7_200, 'Dental checkup & online courses'),

    // --- Month -2 (m2): Income 88,500 | Expense 60,500 (closing -1,500 negative carry-over!) ---
    tx('m2-inc-1', dateInMonth(m2, 1), 'income', 'Income', 82_000, 'Monthly salary credit', true),
    tx('m2-inc-2', dateInMonth(m2, 14), 'income', 'Income', 6_500, 'UI design advisory payout'),
    tx('m2-rent', dateInMonth(m2, 2), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
    tx('m2-food-1', dateInMonth(m2, 9), 'expense', 'Food', 7_200, 'Groceries & family dinner hosting'),
    tx('m2-food-2', dateInMonth(m2, 21), 'expense', 'Food', 6_300, 'Restaurants & food delivery'),
    tx('m2-travel', dateInMonth(m2, 15), 'expense', 'Travel', 9_000, 'Return flight to Jaipur', false, 'demo-acc-icici-cc'),
    tx('m2-shop', dateInMonth(m2, 18), 'expense', 'Shopping', 6_000, 'Noise-cancelling earbuds', false, 'demo-acc-icici-cc'),
    tx('m2-bills', dateInMonth(m2, 7), 'expense', 'Bills', 4_500, 'Utility bills & broadband', true),
    tx('m2-other', dateInMonth(m2, 24), 'expense', 'Other', 9_500, 'Home ergonomics chair & tools'),

    // --- Month -1 (m1): Income 85,000 | Expense 50,500 (closing +3,000 recovered!) ---
    tx('m1-inc-1', dateInMonth(m1, 1), 'income', 'Income', 85_000, 'Monthly salary credit', true),
    tx('m1-rent', dateInMonth(m1, 2), 'expense', 'Rent', 18_000, 'Apartment rent — Indiranagar', true),
    tx('m1-food-1', dateInMonth(m1, 6), 'expense', 'Food', 3_900, 'Supermarket & organic vegetables'),
    tx('m1-food-2', dateInMonth(m1, 18), 'expense', 'Food', 2_600, 'Coffee & weekday lunches', false, 'demo-acc-cash'),
    tx('m1-travel', dateInMonth(m1, 11), 'expense', 'Travel', 4_000, 'Fuel & intercity cab'),
    tx('m1-shop', dateInMonth(m1, 15), 'expense', 'Shopping', 6_000, 'Kitchen blender & glassware', false, 'demo-acc-icici-cc'),
    tx('m1-bills', dateInMonth(m1, 7), 'expense', 'Bills', 4_600, 'Power bill, mobile & fiber', true),
    tx('m1-other', dateInMonth(m1, 22), 'expense', 'Other', 11_400, 'Health insurance top-up & gifts'),

    ...currentMonthPersonalTxs,

    // --- Business Workspace Transactions (strictly isolated from Personal) ---
    bizTx('m2-rev-1', dateInMonth(m2, 5), 'income', 'Income', 340_000, 'Retainer payout — Verve Logistics'),
    bizTx('m2-exp-1', dateInMonth(m2, 8), 'expense', 'Rent', 65_000, 'Bengaluru co-working studio lease', true),
    bizTx('m2-exp-2', dateInMonth(m2, 14), 'expense', 'Bills', 48_000, 'AWS & cloud observability stack', true),
    bizTx('m1-rev-1', dateInMonth(m1, 4), 'income', 'Income', 415_000, 'Milestone invoice — Northstar Retail'),
    bizTx('m1-exp-1', dateInMonth(m1, 6), 'expense', 'Rent', 65_000, 'Bengaluru co-working studio lease', true),
    bizTx('m1-exp-2', dateInMonth(m1, 12), 'expense', 'Bills', 52_000, 'Cloud infrastructure & SaaS seats', true),
    bizTx('m1-exp-3', dateInMonth(m1, 19), 'expense', 'Travel', 28_500, 'Mumbai client discovery visit', false, 'demo-acc-biz-card'),
    bizTx('m0-rev-1', dateInMonth(m0, Math.min(3, maxDayM0), maxDayM0), 'income', 'Income', 460_000, 'Quarterly platform retainer — Verve Logistics'),
    bizTx('m0-exp-1', dateInMonth(m0, Math.min(2, maxDayM0), maxDayM0), 'expense', 'Rent', 65_000, 'Bengaluru co-working studio lease', true),
    bizTx('m0-exp-2', dateInMonth(m0, Math.min(7, maxDayM0), maxDayM0), 'expense', 'Bills', 54_200, 'AWS production & workspace licenses', true),
    bizTx('m0-exp-3', dateInMonth(m0, Math.min(10, maxDayM0), maxDayM0), 'expense', 'Other', 32_000, 'Legal & GST compliance retainer'),
  ];

  // Dynamically align HDFC & Kotak reconciled statement balances to exact ledger closing balances (₹0 diff)
  for (const acc of accounts) {
    if (acc.id === 'demo-acc-hdfc' || acc.id === 'demo-acc-biz-current') {
      acc.reconciledBalancePaise = computeDemoAccountClosingBalance(acc, transactions);
    }
  }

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

  const savingsGoals: SavingsGoal[] = [
    {
      id: 'demo-goal-emergency',
      name: '6-Month Emergency Reserve',
      description: 'Liquid cash cushion covering rent, groceries, and fixed obligations.',
      targetAmountPaise: rupeesToPaise(300_000),
      targetDate: addDays(today, 220),
      monthlyCommitmentPaise: rupeesToPaise(20_000),
      contributions: [
        { id: 'demo-gc-1', date: dateInMonth(m3, 5), amountPaise: rupeesToPaise(75_000), note: 'Initial reserve transfer' },
        { id: 'demo-gc-2', date: dateInMonth(m2, 5), amountPaise: rupeesToPaise(60_000), note: 'Bonus allocation' },
        { id: 'demo-gc-3', date: dateInMonth(m1, 5), amountPaise: rupeesToPaise(50_000), note: 'Monthly savings sweep' },
        { id: 'demo-gc-4', date: dateInMonth(m0, Math.min(5, maxDayM0), maxDayM0), amountPaise: rupeesToPaise(25_000), note: 'Current month top-up' },
      ],
    },
    {
      id: 'demo-goal-japan',
      name: 'Kyoto & Tokyo Autumn Trip',
      description: 'Flights, rail pass, and boutique stays.',
      targetAmountPaise: rupeesToPaise(180_000),
      targetDate: addDays(today, 150),
      monthlyCommitmentPaise: rupeesToPaise(15_000),
      contributions: [
        { id: 'demo-gc-5', date: dateInMonth(m2, 12), amountPaise: rupeesToPaise(35_000), note: 'Travel fund seed' },
        { id: 'demo-gc-6', date: dateInMonth(m1, 12), amountPaise: rupeesToPaise(30_000), note: 'Freelance earnings transfer' },
      ],
    },
    {
      id: 'demo-goal-macbook',
      name: 'Workstation Upgrade',
      description: 'Next-gen laptop and 5K monitor for studio work.',
      targetAmountPaise: rupeesToPaise(150_000),
      targetDate: addDays(today, 90),
      monthlyCommitmentPaise: rupeesToPaise(10_000),
      contributions: [
        { id: 'demo-gc-7', date: dateInMonth(m1, 18), amountPaise: rupeesToPaise(45_000), note: 'Equipment reserve' },
      ],
    },
  ];

  const bills: Bill[] = [
    {
      id: 'demo-bill-society',
      name: 'Apartment Maintenance Dues',
      amountPaise: rupeesToPaise(4_200),
      dueDate: addDays(today, 4),
      category: 'Bills',
      recurrence: 'monthly',
      status: 'unpaid',
      workspace: 'personal',
      note: 'RWA monthly upkeep & water charges',
    },
    {
      id: 'demo-bill-insurance',
      name: 'Family Health Policy Premium',
      amountPaise: rupeesToPaise(14_800),
      dueDate: addDays(today, 19),
      category: 'Other',
      recurrence: 'yearly',
      status: 'unpaid',
      workspace: 'personal',
      note: 'HDFC Ergo annual renewal',
    },
    {
      id: 'demo-bill-biz-gst',
      name: 'Monthly GST Filing & Settlement',
      amountPaise: rupeesToPaise(38_500),
      dueDate: addDays(today, 5),
      category: 'Bills',
      recurrence: 'monthly',
      status: 'unpaid',
      workspace: 'business',
      note: 'GSTR-3B statutory remittance',
    },
  ];

  const business: BusinessWorkspaceState = {
    organizationName: 'Meridian Studio Pvt. Ltd.',
    activeActorMemberId: 'demo-member-ananya',
    budgets: {
      overallMonthlyPaise: rupeesToPaise(250_000),
      categories: {
        Rent: rupeesToPaise(70_000),
        Bills: rupeesToPaise(65_000),
        Travel: rupeesToPaise(35_000),
        Food: rupeesToPaise(20_000),
        Shopping: rupeesToPaise(25_000),
        Other: rupeesToPaise(35_000),
      },
    },
    teamMembers: [
      {
        id: 'demo-member-ananya',
        name: 'Ananya Rao',
        email: 'ananya@meridianstudio.in',
        role: 'finance_manager',
        department: 'Finance',
        status: 'active',
      },
      {
        id: 'demo-member-rohan',
        name: 'Rohan Mehta',
        email: 'rohan@meridianstudio.in',
        role: 'owner',
        department: 'Executive',
        status: 'active',
      },
      {
        id: 'demo-member-dev',
        name: 'Dev Patel',
        email: 'dev@meridianstudio.in',
        role: 'employee',
        department: 'Engineering',
        status: 'active',
      },
      {
        id: 'demo-member-meera',
        name: 'Meera Nair',
        email: 'meera@meridianstudio.in',
        role: 'accountant',
        department: 'Accounting',
        status: 'active',
      },
    ],
    expenseRequests: [
      {
        id: 'demo-req-1',
        date: addDays(today, -1),
        submittedByMemberId: 'demo-member-dev',
        category: 'Bills',
        amountPaise: rupeesToPaise(14_500),
        vendorName: 'Figma Organization',
        department: 'Engineering',
        note: 'Quarterly design system seats renewal',
        status: 'pending',
      },
      {
        id: 'demo-req-2',
        date: addDays(today, -3),
        submittedByMemberId: 'demo-member-dev',
        category: 'Travel',
        amountPaise: rupeesToPaise(11_800),
        vendorName: 'IndiGo Airlines',
        department: 'Engineering',
        note: 'Client onboarding flight BLR-HYD',
        status: 'pending',
      },
      {
        id: 'demo-req-3',
        date: addDays(today, -8),
        submittedByMemberId: 'demo-member-meera',
        category: 'Other',
        amountPaise: rupeesToPaise(9_200),
        vendorName: 'ClearTax Pro',
        department: 'Accounting',
        note: 'Annual e-invoicing compliance add-on',
        status: 'approved',
        reviewedByMemberId: 'demo-member-ananya',
        reviewedDate: addDays(today, -7),
        reviewComment: 'Verified against Q2 compliance budget.',
      },
    ],
    contacts: [
      {
        id: 'demo-contact-verve',
        type: 'customer',
        name: 'Verve Logistics Ltd.',
        email: 'ap@vervelogistics.in',
        gstin: '29AABCV4821F1Z5',
        paymentTermsDays: 15,
        notes: 'Enterprise product design retainer',
      },
      {
        id: 'demo-contact-northstar',
        type: 'customer',
        name: 'Northstar Retail Group',
        email: 'finance@northstarretail.in',
        gstin: '27AADCN9014K1Z2',
        paymentTermsDays: 30,
        notes: 'Commerce analytics modernization',
      },
      {
        id: 'demo-contact-aws',
        type: 'vendor',
        name: 'Amazon Web Services India',
        email: 'billing@aws-india.example',
        gstin: '29AABCA8081C1Z8',
        paymentTermsDays: 15,
        notes: 'Cloud hosting & managed Postgres',
      },
    ],
    invoices: [
      {
        id: 'demo-inv-1',
        invoiceNumber: 'INV-2026-041',
        direction: 'receivable',
        contactId: 'demo-contact-northstar',
        contactName: 'Northstar Retail Group',
        issueDate: addDays(today, -12),
        dueDate: addDays(today, 18),
        amountPaise: rupeesToPaise(285_000),
        status: 'sent',
        note: 'Phase 2 Analytics Rollout Milestone',
      },
      {
        id: 'demo-inv-2',
        invoiceNumber: 'INV-2026-038',
        direction: 'receivable',
        contactId: 'demo-contact-verve',
        contactName: 'Verve Logistics Ltd.',
        issueDate: addDays(today, -28),
        dueDate: addDays(today, -4),
        amountPaise: rupeesToPaise(125_000),
        status: 'overdue',
        note: 'Add-on sprint: CFO reporting portal',
      },
      {
        id: 'demo-inv-3',
        invoiceNumber: 'BILL-AWS-0626',
        direction: 'payable',
        contactId: 'demo-contact-aws',
        contactName: 'Amazon Web Services India',
        issueDate: addDays(today, -5),
        dueDate: addDays(today, 10),
        amountPaise: rupeesToPaise(49_800),
        status: 'sent',
        note: 'Production cluster & storage usage',
      },
    ],
    auditLog: [
      {
        id: 'demo-audit-1',
        timestampIso: `${addDays(today, -7)}T14:22:00+05:30`,
        actorName: 'Ananya Rao',
        actorRole: 'finance_manager',
        workspace: 'business',
        action: 'expense.approved',
        targetType: 'expense_request',
        targetId: 'demo-req-3',
        summary: 'Approved ClearTax Pro expense (Accounting): Verified against Q2 compliance budget.',
      },
      {
        id: 'demo-audit-2',
        timestampIso: `${addDays(today, -12)}T10:05:00+05:30`,
        actorName: 'Meera Nair',
        actorRole: 'accountant',
        workspace: 'business',
        action: 'invoice.issued',
        targetType: 'invoice',
        targetId: 'demo-inv-1',
        summary: 'Issued receivable invoice INV-2026-041 to Northstar Retail Group.',
      },
    ],
  };

  return {
    transactions,
    subscriptions,
    budgets,
    accounts,
    savingsGoals,
    bills,
    business,
  };
}

/**
 * Builds specialized judge-demo scenarios for instant one-click evaluation.
 */
export function buildScenarioDataset(preset: DemoScenarioPreset, today: string): DemoDataset {
  const base = buildDemoDataset(today);
  const m0 = getMonthKey(today);
  const todayParts = parseDateParts(today) ?? { year: 2026, month: 6, day: 15 };
  const maxDayM0 = todayParts.day;

  if (preset === 'healthy' || preset === 'business_approvals') {
    return base;
  }

  if (preset === 'overspend') {
    const extraCrisisTxs: Transaction[] = [
      {
        id: 'demo-tx-crisis-1',
        date: dateInMonth(m0, Math.min(11, maxDayM0), maxDayM0),
        type: 'expense',
        category: 'Shopping',
        amountPaise: rupeesToPaise(8_400),
        note: 'Flash sale electronics & smart watch',
        recurring: false,
        workspace: 'personal',
        accountId: 'demo-acc-icici-cc',
      },
      {
        id: 'demo-tx-crisis-2',
        date: dateInMonth(m0, Math.min(13, maxDayM0), maxDayM0),
        type: 'expense',
        category: 'Food',
        amountPaise: rupeesToPaise(4_200),
        note: 'Weekend celebratory dinner & Swiggy orders',
        recurring: false,
        workspace: 'personal',
        accountId: 'demo-acc-hdfc',
      },
      {
        id: 'demo-tx-crisis-3',
        date: dateInMonth(m0, Math.min(14, maxDayM0), maxDayM0),
        type: 'expense',
        category: 'Travel',
        amountPaise: rupeesToPaise(5_800),
        note: 'Last-minute weekend getaway flights',
        recurring: false,
        workspace: 'personal',
        accountId: 'demo-acc-icici-cc',
      },
    ];
    return {
      ...base,
      transactions: [...base.transactions, ...extraCrisisTxs],
    };
  }

  if (preset === 'renewal_storm') {
    const stormSubs: Subscription[] = [
      {
        ...base.subscriptions[0],
        nextRenewalDate: addDays(today, 1),
        billingDay: parseDateParts(addDays(today, 1))?.day ?? 15,
        status: 'active',
      },
      {
        ...base.subscriptions[1],
        nextRenewalDate: addDays(today, -3),
        billingDay: parseDateParts(addDays(today, -3))?.day ?? 10,
        status: 'active',
      },
      {
        ...base.subscriptions[2],
        nextRenewalDate: addDays(today, 2),
        billingDay: parseDateParts(addDays(today, 2))?.day ?? 18,
        status: 'active',
      },
      {
        ...base.subscriptions[3],
        nextRenewalDate: addDays(today, 5),
        billingDay: parseDateParts(addDays(today, 5))?.day ?? 22,
        status: 'active',
      },
      {
        ...base.subscriptions[4],
        nextRenewalDate: addDays(today, 4),
        billingDay: parseDateParts(addDays(today, 4))?.day ?? 21,
        status: 'active',
      },
      {
        ...base.subscriptions[5],
        nextRenewalDate: addDays(today, 3),
        billingDay: parseDateParts(addDays(today, 3))?.day ?? 20,
        status: 'active',
      },
    ];
    return {
      ...base,
      subscriptions: stormSubs,
    };
  }

  // 'empty'
  return {
    transactions: [],
    subscriptions: [],
    budgets: { overallMonthlyPaise: null, categories: {} },
    accounts: [],
    savingsGoals: [],
    bills: [],
    business: {
      ...base.business,
      budgets: { overallMonthlyPaise: null, categories: {} },
      expenseRequests: [],
      invoices: [],
      contacts: [],
      auditLog: [],
    },
  };
}

export function mergeDemoDataset(
  existing: {
    transactions: Transaction[];
    subscriptions: Subscription[];
    budgets: BudgetsConfig;
    accounts?: Account[];
    savingsGoals?: SavingsGoal[];
    bills?: Bill[];
    business?: BusinessWorkspaceState;
  },
  today: string
): DemoDataset {
  const demo = buildDemoDataset(today);

  const nonDemoTransactions = existing.transactions.filter(
    (t) => !t.id.startsWith('demo-tx-') && !t.id.startsWith('demo-biz-tx-')
  );
  const nonDemoSubscriptions = existing.subscriptions.filter(
    (s) => !s.id.startsWith('demo-sub-')
  );
  const nonDemoAccounts = (existing.accounts ?? []).filter(
    (a) => !a.id.startsWith('demo-acc-')
  );
  const nonDemoGoals = (existing.savingsGoals ?? []).filter(
    (g) => !g.id.startsWith('demo-goal-')
  );
  const nonDemoBills = (existing.bills ?? []).filter(
    (b) => !b.id.startsWith('demo-bill-')
  );

  // Preserve non-demo user-created Business records cleanly
  const existingBiz = existing.business;
  const mergedBusiness: BusinessWorkspaceState = existingBiz
    ? {
        ...demo.business,
        organizationName: existingBiz.organizationName || demo.business.organizationName,
        teamMembers: [
          ...demo.business.teamMembers,
          ...existingBiz.teamMembers.filter(
            (m) => !m.id.startsWith('demo-member-') && m.id !== 'member-owner'
          ),
        ],
        expenseRequests: [
          ...demo.business.expenseRequests,
          ...existingBiz.expenseRequests.filter((r) => !r.id.startsWith('demo-req-')),
        ],
        invoices: [
          ...demo.business.invoices,
          ...existingBiz.invoices.filter((i) => !i.id.startsWith('demo-inv-')),
        ],
        contacts: [
          ...demo.business.contacts,
          ...existingBiz.contacts.filter((c) => !c.id.startsWith('demo-contact-')),
        ],
        auditLog: [
          ...demo.business.auditLog,
          ...existingBiz.auditLog.filter((a) => !a.id.startsWith('demo-audit-')),
        ],
      }
    : demo.business;

  return {
    transactions: [...demo.transactions, ...nonDemoTransactions],
    subscriptions: [...demo.subscriptions, ...nonDemoSubscriptions],
    budgets: demo.budgets,
    accounts: [...demo.accounts, ...nonDemoAccounts],
    savingsGoals: [...demo.savingsGoals, ...nonDemoGoals],
    bills: [...demo.bills, ...nonDemoBills],
    business: mergedBusiness,
  };
}
