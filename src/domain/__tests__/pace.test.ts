import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addMonthsPreservingDay,
  daysInMonth,
  diffDays,
  isValidDateString,
} from '../dates';
import { formatINR, rupeesToPaise } from '../money';
import {
  calculateSafeToSpend,
  evaluateAllBudgets,
  evaluateBudgetForMonth,
  getBudgetStatus,
} from '../budgets';
import {
  calculateMonthlyBurn,
  getSubscriptionRenewalInfo,
  markSubscriptionPaid,
  revertSubscriptionOnExpenseDelete,
} from '../subscriptions';
import { calculateMonthEndForecast } from '../forecast';
import {
  exportTransactionsToCsv,
  importTransactionsFromCsv,
} from '../csv';
import { buildDemoDataset, mergeDemoDataset } from '../demo';
import { calculateAnalytics } from '../analytics';
import {
  createInitialDemoState,
  loadStateFromStorage,
  parseAndValidateBackupJson,
  saveStateToStorage,
  serializeBackupJson,
  STORAGE_KEY,
} from '../../storage/storage';
import type { BudgetsConfig, Subscription, Transaction } from '../types';

// ---------------------------------------------------------------------------
// 1. CARRY-OVER CALCULATIONS (Hand-calculated official requirements)
// ---------------------------------------------------------------------------

test('Carry-over: Budget 20000, spending 17000, 24000, 18000 -> closing +3000, -1000, +1000', () => {
  const budget = rupeesToPaise(20_000);
  const txs: Transaction[] = [
    { id: '1', date: '2026-01-10', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(17_000), note: 'Jan', recurring: false },
    { id: '2', date: '2026-02-12', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(24_000), note: 'Feb', recurring: false },
    { id: '3', date: '2026-03-15', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(18_000), note: 'Mar', recurring: false },
  ];

  const evalMar = evaluateBudgetForMonth(txs, budget, '2026-03');
  assert.equal(evalMar.history.length, 3);
  assert.equal(evalMar.history[0].closingCarryOverPaise, rupeesToPaise(3_000));
  assert.equal(evalMar.history[1].closingCarryOverPaise, rupeesToPaise(-1_000));
  assert.equal(evalMar.history[2].closingCarryOverPaise, rupeesToPaise(1_000));
});

test('Carry-over: Changing month 1 spending to 15000 recalculates -> +5000, +1000, +3000', () => {
  const budget = rupeesToPaise(20_000);
  const txs: Transaction[] = [
    { id: '1', date: '2026-01-10', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(15_000), note: 'Jan edited', recurring: false },
    { id: '2', date: '2026-02-12', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(24_000), note: 'Feb', recurring: false },
    { id: '3', date: '2026-03-15', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(18_000), note: 'Mar', recurring: false },
  ];

  const evalMar = evaluateBudgetForMonth(txs, budget, '2026-03');
  assert.equal(evalMar.history[0].closingCarryOverPaise, rupeesToPaise(5_000));
  assert.equal(evalMar.history[1].closingCarryOverPaise, rupeesToPaise(1_000));
  assert.equal(evalMar.history[2].closingCarryOverPaise, rupeesToPaise(3_000));
});

test('Carry-over: Deleting a 2000 expense in month 2 from original figures -> +3000, +1000, +3000', () => {
  const budget = rupeesToPaise(20_000);
  const originalTxs: Transaction[] = [
    { id: '1', date: '2026-01-10', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(17_000), note: 'Jan', recurring: false },
    { id: '2a', date: '2026-02-12', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(22_000), note: 'Feb main', recurring: false },
    { id: '2b', date: '2026-02-18', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(2_000), note: 'Feb extra', recurring: false },
    { id: '3', date: '2026-03-15', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(18_000), note: 'Mar', recurring: false },
  ];

  // Delete the 2000 expense in month 2
  const afterDelete = originalTxs.filter((t) => t.id !== '2b');
  const evalMar = evaluateBudgetForMonth(afterDelete, budget, '2026-03');
  assert.equal(evalMar.history[0].closingCarryOverPaise, rupeesToPaise(3_000));
  assert.equal(evalMar.history[1].closingCarryOverPaise, rupeesToPaise(1_000));
  assert.equal(evalMar.history[2].closingCarryOverPaise, rupeesToPaise(3_000));
});

test('Carry-over: Empty months still accumulate monthly budget', () => {
  const budget = rupeesToPaise(10_000);
  const txs: Transaction[] = [
    { id: '1', date: '2026-01-05', type: 'expense', category: 'Travel', amountPaise: rupeesToPaise(8_000), note: 'Jan', recurring: false },
    // Feb has zero transactions
    { id: '2', date: '2026-03-05', type: 'expense', category: 'Travel', amountPaise: rupeesToPaise(5_000), note: 'Mar', recurring: false },
  ];

  const evalMar = evaluateBudgetForMonth(txs, budget, '2026-03');
  assert.equal(evalMar.history.length, 3);
  assert.equal(evalMar.history[0].closingCarryOverPaise, rupeesToPaise(2_000));
  assert.equal(evalMar.history[1].closingCarryOverPaise, rupeesToPaise(12_000));
  assert.equal(evalMar.history[2].availableBudgetPaise, rupeesToPaise(22_000));
  assert.equal(evalMar.history[2].closingCarryOverPaise, rupeesToPaise(17_000));
});

// ---------------------------------------------------------------------------
// 2. BUDGET THRESHOLDS (80% warning, 100% exceeded, <= 0 available exceeded)
// ---------------------------------------------------------------------------

test('Budget thresholds: exactly 80% warns, exactly 100% is exceeded, <=0 available is exceeded', () => {
  const budget = rupeesToPaise(10_000);
  assert.equal(getBudgetStatus(budget, budget, rupeesToPaise(7_999.99)).status, 'ok');
  assert.equal(getBudgetStatus(budget, budget, rupeesToPaise(8_000)).status, 'warning');
  assert.equal(getBudgetStatus(budget, budget, rupeesToPaise(9_999.99)).status, 'warning');
  assert.equal(getBudgetStatus(budget, budget, rupeesToPaise(10_000)).status, 'exceeded');
  assert.equal(getBudgetStatus(budget, 0, 0).status, 'exceeded');
  assert.equal(getBudgetStatus(budget, rupeesToPaise(-500), 0).status, 'exceeded');
  assert.equal(getBudgetStatus(null, 0, rupeesToPaise(500)).status, 'none');
});

// ---------------------------------------------------------------------------
// 3. MONTH-END FORECAST & ZERO DOUBLE-COUNTING
// ---------------------------------------------------------------------------

test('Forecast: Today June 10, non-recurring 5000, unpaid monthly renewal 500 -> 15500 before & after marking paid', () => {
  const today = '2026-06-10';
  const txs: Transaction[] = [
    { id: 't1', date: '2026-06-04', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(5_000), note: 'Groceries', recurring: false },
  ];
  const sub: Subscription = {
    id: 's1',
    name: 'Cloud Music',
    amountPaise: rupeesToPaise(500),
    cycle: 'monthly',
    category: 'Bills',
    nextRenewalDate: '2026-06-15',
    billingDay: 15,
    status: 'active',
    paidRenewalDates: [],
  };
  const budgets: BudgetsConfig = { overallMonthlyPaise: rupeesToPaise(20_000), categories: {} };

  const before = calculateMonthEndForecast(txs, [sub], budgets, today);
  assert.equal(before.projectedNonRecurringPaise, rupeesToPaise(15_000));
  assert.equal(before.recurringInMonthPaise, 0);
  assert.equal(before.unpaidRenewalsDuePaise, rupeesToPaise(500));
  assert.equal(before.projectedTotalPaise, rupeesToPaise(15_500));

  // Mark subscription paid on June 10
  const paidResult = markSubscriptionPaid(sub, today, txs, 'tx-sub-paid-1');
  assert.equal(paidResult.ok, true);
  assert.ok(paidResult.updatedSubscription);
  assert.ok(paidResult.createdTransaction);
  assert.equal(paidResult.createdTransaction.recurring, true);
  assert.equal(paidResult.createdTransaction.date, today);
  assert.equal(paidResult.updatedSubscription.nextRenewalDate, '2026-07-15');

  const afterTxs = [...txs, paidResult.createdTransaction];
  const afterSubs = [paidResult.updatedSubscription];
  const after = calculateMonthEndForecast(afterTxs, afterSubs, budgets, today);
  assert.equal(after.projectedNonRecurringPaise, rupeesToPaise(15_000));
  assert.equal(after.recurringInMonthPaise, rupeesToPaise(500));
  assert.equal(after.unpaidRenewalsDuePaise, 0);
  assert.equal(after.projectedTotalPaise, rupeesToPaise(15_500));

  // Prevent paying same renewal twice
  const duplicatePay = markSubscriptionPaid(sub, today, afterTxs, 'tx-sub-paid-2');
  assert.equal(duplicatePay.ok, false);
  assert.equal(duplicatePay.error, 'already-paid');

  // Deleting linked expense reverts renewal to unpaid again
  const revertedSubs = revertSubscriptionOnExpenseDelete(afterSubs, paidResult.createdTransaction);
  assert.equal(revertedSubs[0].nextRenewalDate, '2026-06-15');
  assert.equal(revertedSubs[0].paidRenewalDates.length, 0);
});

test('Forecast excludes paused subscriptions and yearly renewals not due this month', () => {
  const today = '2026-06-10';
  const subs: Subscription[] = [
    {
      id: 'p1',
      name: 'Paused Gym',
      amountPaise: rupeesToPaise(2_000),
      cycle: 'monthly',
      category: 'Other',
      nextRenewalDate: '2026-06-12',
      billingDay: 12,
      status: 'paused',
      paidRenewalDates: [],
    },
    {
      id: 'y1',
      name: 'Yearly Suite',
      amountPaise: rupeesToPaise(12_000),
      cycle: 'yearly',
      category: 'Bills',
      nextRenewalDate: '2026-08-05',
      billingDay: 5,
      status: 'active',
      paidRenewalDates: [],
    },
    {
      id: 'y2',
      name: 'Yearly Domain Due June',
      amountPaise: rupeesToPaise(1_200),
      cycle: 'yearly',
      category: 'Bills',
      nextRenewalDate: '2026-06-25',
      billingDay: 25,
      status: 'active',
      paidRenewalDates: [],
    },
  ];
  const budgets: BudgetsConfig = { overallMonthlyPaise: null, categories: {} };
  const forecast = calculateMonthEndForecast([], subs, budgets, today);
  assert.equal(forecast.unpaidRenewalsDuePaise, rupeesToPaise(1_200));
});

// ---------------------------------------------------------------------------
// 4. DATES, LEAP YEARS & SUBSCRIPTION BILLING RULES
// ---------------------------------------------------------------------------

test('Leap years: Feb 2028 has 29 days, Feb 2027 has 28 days', () => {
  assert.equal(daysInMonth(2028, 2), 29);
  assert.equal(daysInMonth(2027, 2), 28);
  assert.equal(isValidDateString('2028-02-29'), true);
  assert.equal(isValidDateString('2027-02-29'), false);
});

test('Billing day preservation: 31 Jan -> last day of Feb -> 31 Mar', () => {
  const feb2027 = addMonthsPreservingDay('2027-01-31', 1, 31);
  assert.equal(feb2027, '2027-02-28');
  const mar2027 = addMonthsPreservingDay(feb2027, 1, 31);
  assert.equal(mar2027, '2027-03-31');

  const feb2028 = addMonthsPreservingDay('2028-01-31', 1, 31);
  assert.equal(feb2028, '2028-02-29');
  const mar2028 = addMonthsPreservingDay(feb2028, 1, 31);
  assert.equal(mar2028, '2028-03-31');
});

test('7-day renewal boundary: 7 included, 8 not; overdue marked overdue', () => {
  const today = '2026-06-10';
  const makeSub = (date: string): Subscription => ({
    id: date,
    name: 'Test',
    amountPaise: 10000,
    cycle: 'monthly',
    category: 'Bills',
    nextRenewalDate: date,
    billingDay: 10,
    status: 'active',
    paidRenewalDates: [],
  });

  const overdue = getSubscriptionRenewalInfo(makeSub('2026-06-09'), today);
  assert.equal(overdue.urgency, 'overdue');
  assert.equal(overdue.isEligibleToMarkPaid, true);

  const day7 = getSubscriptionRenewalInfo(makeSub('2026-06-17'), today);
  assert.equal(diffDays(today, '2026-06-17'), 7);
  assert.equal(day7.urgency, 'due-soon');
  assert.equal(day7.isEligibleToMarkPaid, true);

  const day8 = getSubscriptionRenewalInfo(makeSub('2026-06-18'), today);
  assert.equal(diffDays(today, '2026-06-18'), 8);
  assert.equal(day8.urgency, 'upcoming');
  assert.equal(day8.isEligibleToMarkPaid, false);
});

test('Monthly burn rounds yearly/12 to nearest paisa and ignores paused', () => {
  const subs: Subscription[] = [
    { id: '1', name: 'M', amountPaise: rupeesToPaise(500), cycle: 'monthly', category: 'Bills', nextRenewalDate: '2026-06-15', billingDay: 15, status: 'active', paidRenewalDates: [] },
    { id: '2', name: 'Y', amountPaise: rupeesToPaise(1_499), cycle: 'yearly', category: 'Shopping', nextRenewalDate: '2026-09-01', billingDay: 1, status: 'active', paidRenewalDates: [] },
    { id: '3', name: 'P', amountPaise: rupeesToPaise(1_000), cycle: 'monthly', category: 'Other', nextRenewalDate: '2026-06-20', billingDay: 20, status: 'paused', paidRenewalDates: [] },
  ];
  // 50000 + Math.round(149900 / 12) = 50000 + 12492 = 62492
  assert.equal(calculateMonthlyBurn(subs), 62_492);
});

test('Safe-to-Spend computes standard daily and cautious daily subtracting unpaid renewals', () => {
  const today = '2026-06-21'; // 10 days left including June 21 (21..30)
  const txs: Transaction[] = [
    { id: 't1', date: '2026-06-05', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(10_000), note: 'Food', recurring: false },
  ];
  const subs: Subscription[] = [
    { id: 's1', name: 'Overdue', amountPaise: rupeesToPaise(1_000), cycle: 'monthly', category: 'Bills', nextRenewalDate: '2026-06-18', billingDay: 18, status: 'active', paidRenewalDates: [] },
    { id: 's2', name: 'Due end', amountPaise: rupeesToPaise(1_000), cycle: 'monthly', category: 'Bills', nextRenewalDate: '2026-06-29', billingDay: 29, status: 'active', paidRenewalDates: [] },
  ];
  const budgets: BudgetsConfig = { overallMonthlyPaise: rupeesToPaise(20_000), categories: {} };

  const safe = calculateSafeToSpend(txs, subs, budgets, today);
  assert.equal(safe.daysLeftIncludingToday, 10);
  assert.equal(safe.remainingPaise, rupeesToPaise(10_000));
  assert.equal(safe.dailyPaise, rupeesToPaise(1_000));
  assert.equal(safe.cautiousRemainingPaise, rupeesToPaise(8_000));
  assert.equal(safe.cautiousDailyPaise, rupeesToPaise(800));
});

// ---------------------------------------------------------------------------
// 5. CSV IMPORT & EXPORT
// ---------------------------------------------------------------------------

test('CSV: rejects invalid date and zero amount, skips duplicates, parses quoted commas', () => {
  const existing: Transaction[] = [
    { id: 'e1', date: '2026-06-01', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(250), note: 'Coffee, toast', recurring: false },
  ];

  const csv = [
    'date,type,category,amount,note',
    '2026-06-01,expense,Food,250,"Coffee, toast"', // duplicate of existing
    '2027-02-29,expense,Food,100,Invalid leap day', // invalid date
    '2026-06-02,expense,Travel,0,Zero amount', // zero amount
    '2026-06-02,income,Food,500,Wrong category for income', // mismatched category
    '2026-06-03,expense,Food,450.50,"Lunch, team ""special"""', // valid quoted commas & quotes
    '2026-06-03,expense,Food,450.50,"Lunch, team ""special"""', // intra-file duplicate
    '2026-06-04,income,Income,5000,Freelance payout', // valid income
  ].join('\n');

  const result = importTransactionsFromCsv(csv, existing);
  assert.equal(result.headerError, undefined);
  assert.equal(result.imported.length, 2);
  assert.equal(result.skippedDuplicates, 2);
  assert.equal(result.rejected.length, 3);
  assert.equal(result.imported[0].note, 'Lunch, team "special"');
  assert.equal(result.imported[0].amountPaise, 45_050);
  assert.equal(result.imported[0].recurring, false);
  assert.equal(result.imported[1].category, 'Income');

  // Round-trip export
  const exported = exportTransactionsToCsv(result.imported);
  assert.ok(exported.startsWith('date,type,category,amount,note'));
  assert.ok(exported.includes('"Lunch, team ""special"""'));
});

// ---------------------------------------------------------------------------
// 6. DEMO DATA & INR FORMATTING & ANALYTICS
// ---------------------------------------------------------------------------

test('Demo data has warning & exceeded budgets, active/paused subs, and is idempotent when loaded twice', () => {
  const today = '2026-06-15';
  const first = buildDemoDataset(today);
  const second = mergeDemoDataset(first, today);
  assert.equal(second.transactions.length, first.transactions.length);
  assert.equal(second.subscriptions.length, first.subscriptions.length);

  const personalDemoTxs = first.transactions.filter((t) => (t.workspace ?? 'personal') === 'personal');
  const summary = evaluateAllBudgets(personalDemoTxs, first.budgets, '2026-06');
  assert.ok(summary.alerts.some((a) => a.status === 'warning'), 'Demo should include at least one warning budget');
  assert.ok(summary.alerts.some((a) => a.status === 'exceeded'), 'Demo should include at least one exceeded budget');

  const analytics = calculateAnalytics(personalDemoTxs, today);
  assert.equal(analytics.insight.kind, 'category-increase');
});

test('INR formatting uses Indian number grouping', () => {
  assert.equal(formatINR(rupeesToPaise(123_456)), '₹1,23,456');
  assert.equal(formatINR(rupeesToPaise(-25_000)), '-₹25,000');
  assert.equal(formatINR(rupeesToPaise(3_000), { showSign: true }), '+₹3,000');
});

test('Storage: persists & reloads valid state, detects corrupt JSON without overwriting', () => {
  const backing = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return backing.size;
    },
    clear: () => backing.clear(),
    getItem: (k) => (backing.has(k) ? backing.get(k)! : null),
    key: (i) => Array.from(backing.keys())[i] ?? null,
    removeItem: (k) => {
      backing.delete(k);
    },
    setItem: (k, v) => {
      backing.set(k, String(v));
    },
  };

  // Empty initially
  assert.equal(loadStateFromStorage(mockStorage).status, 'empty');

  // Save & reload
  const initial = createInitialDemoState();
  const saved = saveStateToStorage(initial, mockStorage);
  assert.equal(saved.ok, true);
  const reloaded = loadStateFromStorage(mockStorage);
  assert.equal(reloaded.status, 'ok');
  assert.equal(reloaded.state?.transactions.length, initial.transactions.length);

  // Backup round-trip
  const backupStr = serializeBackupJson(initial);
  const restored = parseAndValidateBackupJson(backupStr);
  assert.equal(restored.ok, true);

  // Corrupt JSON detection leaves raw data untouched
  backing.set(STORAGE_KEY, '{corrupt json!!!');
  const corrupt = loadStateFromStorage(mockStorage);
  assert.equal(corrupt.status, 'error');
  assert.equal(corrupt.errorKind, 'corrupt');
  assert.equal(corrupt.rawCorruptData, '{corrupt json!!!');
  assert.equal(backing.get(STORAGE_KEY), '{corrupt json!!!');
});

test('Simulated date change recalculates Safe-to-Spend days remaining and renewal urgency', () => {
  const sub: Subscription = {
    id: 's-sim',
    name: 'Plan',
    amountPaise: rupeesToPaise(1_000),
    cycle: 'monthly',
    category: 'Bills',
    nextRenewalDate: '2026-06-20',
    billingDay: 20,
    status: 'active',
    paidRenewalDates: [],
  };
  const budgets: BudgetsConfig = { overallMonthlyPaise: rupeesToPaise(30_000), categories: {} };

  const early = calculateSafeToSpend([], [sub], budgets, '2026-06-01');
  const late = calculateSafeToSpend([], [sub], budgets, '2026-06-26');
  assert.equal(early.daysLeftIncludingToday, 30);
  assert.equal(late.daysLeftIncludingToday, 5);
  assert.equal(getSubscriptionRenewalInfo(sub, '2026-06-10').urgency, 'upcoming');
  assert.equal(getSubscriptionRenewalInfo(sub, '2026-06-15').urgency, 'due-soon');
  assert.equal(getSubscriptionRenewalInfo(sub, '2026-06-22').urgency, 'overdue');
});

// ---------------------------------------------------------------------------
// 7. V2 PLATFORM TESTS: ACCOUNTS, TRANSFERS, GOALS, BILLS, BUSINESS & ENTITLEMENTS
// ---------------------------------------------------------------------------

import { calculateAccountBalances, validateTransferInput } from '../accounts';
import { evaluateSavingsGoal } from '../goals';
import { evaluateBill, markBillPaid } from '../bills';
import { markInvoicePaid, reviewBusinessExpenseRequest } from '../business';
import { checkEntitlement } from '../entitlements';
import { searchWorkspaceRecords } from '../search';
import { deriveWorkspaceNotifications } from '../notifications';
import { buildFinancialReportModel } from '../pdfReport';
import { validatePaceState } from '../../storage/storage';
import type { Account, Bill, SavingsGoal } from '../types';

test('Accounts & Transfers: internal transfers adjust balances without double-counting in budgets or analytics', () => {
  const accounts: Account[] = [
    { id: 'a1', name: 'Bank', kind: 'bank', institution: 'HDFC', openingBalancePaise: rupeesToPaise(50_000), workspace: 'personal', reconciledBalancePaise: rupeesToPaise(41_000) },
    { id: 'a2', name: 'Cash', kind: 'cash', institution: 'Cash', openingBalancePaise: rupeesToPaise(5_000), workspace: 'personal' },
  ];
  const txs: Transaction[] = [
    { id: 't1', date: '2026-06-05', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(2_000), note: 'Groceries', recurring: false, accountId: 'a1' },
    { id: 't2', date: '2026-06-06', type: 'transfer', category: 'Transfer', amountPaise: rupeesToPaise(10_000), note: 'ATM withdrawal', recurring: false, accountId: 'a1', transferToAccountId: 'a2' },
  ];

  assert.equal(validateTransferInput({ fromAccountId: 'a1', toAccountId: 'a1', amountPaise: 1000 }).ok, false);
  assert.equal(validateTransferInput({ fromAccountId: 'a1', toAccountId: 'a2', amountPaise: 1000 }).ok, true);

  const balances = calculateAccountBalances(accounts, txs, 'personal');
  assert.equal(balances.summaries[0].currentBalancePaise, rupeesToPaise(38_000));
  assert.equal(balances.summaries[1].currentBalancePaise, rupeesToPaise(15_000));
  assert.equal(balances.netWorthPaise, rupeesToPaise(53_000));
  assert.equal(balances.summaries[0].reconciliationDiscrepancyPaise, rupeesToPaise(3_000));

  // Transfer MUST NOT count as expense or income in budgets or analytics
  const budgetEval = evaluateBudgetForMonth(txs, rupeesToPaise(20_000), '2026-06');
  assert.equal(budgetEval.spentPaise, rupeesToPaise(2_000));
  const analytics = calculateAnalytics(txs, '2026-06-15');
  assert.equal(analytics.totalExpensePaise, rupeesToPaise(2_000));
  assert.equal(analytics.totalIncomePaise, 0);
});

test('Savings Goals: computes progress, completion estimate, and on-track vs behind status', () => {
  const goal: SavingsGoal = {
    id: 'g1',
    name: 'Emergency Fund',
    description: 'Reserve',
    targetAmountPaise: rupeesToPaise(100_000),
    targetDate: '2026-10-15',
    monthlyCommitmentPaise: rupeesToPaise(20_000),
    contributions: [
      { id: 'c1', date: '2026-05-01', amountPaise: rupeesToPaise(40_000), note: 'Seed' },
      { id: 'c2', date: '2026-06-01', amountPaise: rupeesToPaise(10_000), note: 'Top up' },
    ],
  };

  const ev = evaluateSavingsGoal(goal, '2026-06-15');
  assert.equal(ev.savedPaise, rupeesToPaise(50_000));
  assert.equal(ev.progressPercent, 50);
  assert.equal(ev.status, 'on_track');

  const behindGoal: SavingsGoal = { ...goal, monthlyCommitmentPaise: rupeesToPaise(5_000) };
  assert.equal(evaluateSavingsGoal(behindGoal, '2026-06-15').status, 'behind');
});

test('Bills: marks recurring bill paid, logs linked expense, and advances due date cleanly', () => {
  const bill: Bill = {
    id: 'b1',
    name: 'Society Dues',
    amountPaise: rupeesToPaise(4_200),
    dueDate: '2026-06-18',
    category: 'Bills',
    recurrence: 'monthly',
    status: 'unpaid',
    workspace: 'personal',
  };

  assert.equal(evaluateBill(bill, '2026-06-15').urgency, 'due-soon');
  const paid = markBillPaid(bill, '2026-06-15', 'tx-bill-1', 'demo-acc-hdfc');
  assert.equal(paid.ok, true);
  assert.equal(paid.updatedBill?.dueDate, '2026-07-18');
  assert.equal(paid.createdTransaction?.linkedBillId, 'b1');
  assert.equal(paid.createdTransaction?.amountPaise, rupeesToPaise(4_200));
});

test('Business Approvals: enforces RBAC, blocks self-approval, posts linked transaction & audit event', () => {
  const demo = buildDemoDataset('2026-06-15');
  const pending = demo.business.expenseRequests.find((r) => r.status === 'pending')!;
  const employee = demo.business.teamMembers.find((m) => m.id === pending.submittedByMemberId)!;
  const manager = demo.business.teamMembers.find((m) => m.role === 'finance_manager')!;

  // Employee cannot approve
  const empAttempt = reviewBusinessExpenseRequest({
    request: pending,
    reviewer: employee,
    decision: 'approved',
    comment: 'Self approve',
    today: '2026-06-15',
    newTransactionId: 'tx-fail',
    newAuditId: 'aud-fail',
  });
  assert.equal(empAttempt.ok, false);

  // Manager cannot self-approve their own submission
  const selfReq = { ...pending, submittedByMemberId: manager.id };
  const selfAttempt = reviewBusinessExpenseRequest({
    request: selfReq,
    reviewer: manager,
    decision: 'approved',
    comment: 'Own request',
    today: '2026-06-15',
    newTransactionId: 'tx-fail-2',
    newAuditId: 'aud-fail-2',
  });
  assert.equal(selfAttempt.ok, false);
  assert.ok(selfAttempt.error?.includes('Separation of duties'));

  // Valid manager approval creates linked transaction + immutable audit event
  const okRes = reviewBusinessExpenseRequest({
    request: pending,
    reviewer: manager,
    decision: 'approved',
    comment: 'Approved within Q2 budget',
    today: '2026-06-15',
    newTransactionId: 'tx-biz-ok',
    newAuditId: 'aud-biz-ok',
    businessAccountId: 'demo-acc-biz-current',
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.updatedRequest?.status, 'approved');
  assert.equal(okRes.createdTransaction?.workspace, 'business');
  assert.equal(okRes.auditEvent?.action, 'expense.approved');

  // Invoice settlement creates linked income transaction
  const receivable = demo.business.invoices.find((i) => i.direction === 'receivable')!;
  const invPaid = markInvoicePaid({
    invoice: receivable,
    actor: manager,
    today: '2026-06-15',
    newTransactionId: 'tx-inv-1',
    newAuditId: 'aud-inv-1',
  });
  assert.equal(invPaid.ok, true);
  assert.equal(invPaid.createdTransaction?.type, 'income');
  assert.equal(invPaid.updatedInvoice?.status, 'paid');
});

test('Entitlements, Workspace-Scoped Search, Notifications, PDF Report Model & v1->v2 Storage Migration', () => {
  assert.equal(checkEntitlement('free', 'pdf_reports').allowed, false);
  assert.equal(checkEntitlement('free', 'pdf_reports').requiredPlan, 'personal_pro');
  assert.equal(checkEntitlement('personal_pro', 'business_workspace').allowed, false);
  assert.equal(checkEntitlement('business', 'business_workspace').allowed, true);
  assert.equal(checkEntitlement('business', 'approval_workflows').allowed, true);

  const state = createInitialDemoState();
  const demoToday = state.transactions.find((t) => t.id === 'demo-tx-m0-inc-1')?.date ?? '2026-06-15';
  // Workspace isolation in global search
  const personalHits = searchWorkspaceRecords(state, 'Northstar', 'personal');
  const businessHits = searchWorkspaceRecords(state, 'Northstar', 'business');
  assert.equal(personalHits.length, 0);
  assert.ok(businessHits.length > 0);

  // Notifications derive real alerts
  const personalNotifs = deriveWorkspaceNotifications(state, demoToday, 'personal');
  assert.ok(personalNotifs.length > 0);
  const businessNotifs = deriveWorkspaceNotifications(state, demoToday, 'business');
  assert.ok(businessNotifs.some((n) => n.targetScreen === 'business_approvals'));

  // PDF Report data assembly matches state
  const report = buildFinancialReportModel(state, demoToday, 'personal');
  assert.equal(report.currency, 'INR');
  assert.ok(report.totalIncomePaise > 0);
  assert.ok(report.budgetRows.length === 6);

  // v1 -> v2 storage migration preserves user transactions without corruption error
  const v1Payload = {
    version: 1,
    transactions: [
      { id: 'legacy-1', date: '2026-06-01', type: 'expense', category: 'Food', amountPaise: 50000, note: 'Legacy lunch', recurring: false },
    ],
    subscriptions: [],
    budgets: { overallMonthlyPaise: 1000000, categories: {} },
    preferences: { theme: 'dark', fontSize: 'md', language: 'en', todayOverride: null },
    initializedDemo: true,
  };
  const migrated = validatePaceState(v1Payload);
  assert.equal(migrated.ok, true);
  if (migrated.ok) {
    assert.equal(migrated.state.version, 2);
    assert.equal(migrated.state.transactions.length, 1);
    assert.equal(migrated.state.transactions[0].id, 'legacy-1');
  }
});

// ---------------------------------------------------------------------------
// 8. V3.0 REGRESSION SUITES: SIGNED RUPEES, TIME-TRAVEL, CSV SAFETY & SMART TOOLS
// ---------------------------------------------------------------------------

import { formatSignedPaiseForInput, parseSignedRupeesInput } from '../money';
import { buildScenarioDataset } from '../demo';
import {
  analyzeSubscriptionWaste,
  autoCategorizeIndianMerchant,
  calculateFinancialHealthScore,
  computeNiceMaxTick,
  detectPotentialSubscriptions,
  generateRenewalsIcs,
  parseNaturalLanguageTransaction,
  simulatePurchaseAffordability,
} from '../smartParser';

test('Signed Rupee Inputs: parses negative credit card dues, commas, decimals, zero, and rejects invalid', () => {
  assert.equal(parseSignedRupeesInput('-4200'), -420_000);
  assert.equal(parseSignedRupeesInput('-18,500.50'), -1_850_050);
  assert.equal(parseSignedRupeesInput('0'), 0);
  assert.equal(parseSignedRupeesInput('-0'), 0);
  assert.equal(parseSignedRupeesInput('1,25,000.25'), 12_500_025);
  assert.equal(parseSignedRupeesInput(''), null);
  assert.equal(parseSignedRupeesInput('-'), null);
  assert.equal(parseSignedRupeesInput('--100'), null);
  assert.equal(parseSignedRupeesInput('abc'), null);
  assert.equal(parseSignedRupeesInput('12.345'), null);
  assert.equal(formatSignedPaiseForInput(-420_000), '-4200');
  assert.equal(formatSignedPaiseForInput(-1_850_050), '-18500.50');
  assert.equal(formatSignedPaiseForInput(0), '0');
});

test('Date Time-Travel (asOfDate): filters future transactions within target month for budgets and analytics', () => {
  const txs: Transaction[] = [
    { id: 'tt1', date: '2026-06-05', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(3_000), note: 'Early food', recurring: false },
    { id: 'tt2', date: '2026-06-20', type: 'expense', category: 'Food', amountPaise: rupeesToPaise(7_000), note: 'Late food', recurring: false },
    { id: 'tt3', date: '2026-06-02', type: 'income', category: 'Income', amountPaise: rupeesToPaise(50_000), note: 'Salary', recurring: true },
  ];
  const budgets: BudgetsConfig = { overallMonthlyPaise: rupeesToPaise(20_000), categories: { Food: rupeesToPaise(8_000) } };

  // As of June 10, the June 20 expense MUST NOT be included
  const earlyBudget = evaluateBudgetForMonth(txs, budgets.overallMonthlyPaise, '2026-06', undefined, '2026-06-10');
  assert.equal(earlyBudget.spentPaise, rupeesToPaise(3_000));

  const earlyAnalytics = calculateAnalytics(txs, '2026-06-10', 6, '2026-06-10');
  assert.equal(earlyAnalytics.totalExpensePaise, rupeesToPaise(3_000));

  // As of June 25, both expenses are included
  const lateBudget = evaluateBudgetForMonth(txs, budgets.overallMonthlyPaise, '2026-06', undefined, '2026-06-25');
  assert.equal(lateBudget.spentPaise, rupeesToPaise(10_000));
});

test('CSV v3.0: accepts flexible column order, transfer round-trip, and neutralizes formula injection', () => {
  // Reordered columns + recurring + transfer row
  const reorderedCsv = [
    'amount,note,category,date,type,recurring',
    '1250.50,Swiggy dinner,Food,2026-06-12,expense,no',
    '15000,Card payment,Transfer,2026-06-13,transfer,no',
    '45000,Client invoice,Income,2026-06-14,income,yes',
  ].join('\n');

  const imported = importTransactionsFromCsv(reorderedCsv, []);
  assert.equal(imported.headerError, undefined);
  assert.equal(imported.imported.length, 3);
  assert.equal(imported.imported[0].amountPaise, 125_050);
  assert.equal(imported.imported[1].type, 'transfer');
  assert.equal(imported.imported[1].category, 'Transfer');
  assert.equal(imported.imported[2].recurring, true);

  // Formula-injection sanitization on export (=, +, -, @)
  const dangerousTxs: Transaction[] = [
    { id: 'f1', date: '2026-06-15', type: 'expense', category: 'Other', amountPaise: 50_000, note: '=HYPERLINK("http://evil")', recurring: false },
    { id: 'f2', date: '2026-06-15', type: 'expense', category: 'Other', amountPaise: 20_000, note: '+SUM(A1:A2)', recurring: false },
    { id: 'f3', date: '2026-06-15', type: 'expense', category: 'Other', amountPaise: 10_000, note: '@cmd', recurring: false },
  ];
  const safeCsv = exportTransactionsToCsv(dangerousTxs);
  assert.ok(safeCsv.includes("'=HYPERLINK"), 'Leading = must be neutralized');
  assert.ok(safeCsv.includes("'+SUM"), 'Leading + must be neutralized');
  assert.ok(safeCsv.includes("'@cmd"), 'Leading @ must be neutralized');
});

test('Natural-Language Quick-Add & Indian Merchant Auto-Categorizer', () => {
  assert.equal(autoCategorizeIndianMerchant('Swiggy Biryani dinner'), 'Food');
  assert.equal(autoCategorizeIndianMerchant('Uber auto to Indiranagar'), 'Travel');
  assert.equal(autoCategorizeIndianMerchant('BESCOM electricity bill'), 'Bills');
  assert.equal(autoCategorizeIndianMerchant('Myntra shoes sale'), 'Shopping');
  assert.equal(autoCategorizeIndianMerchant('Flat rent NoBroker'), 'Rent');

  const p1 = parseNaturalLanguageTransaction('Swiggy 450 yesterday', '2026-06-15');
  assert.equal(p1.amountPaise, 45_000);
  assert.equal(p1.category, 'Food');
  assert.equal(p1.date, '2026-06-14');
  assert.equal(p1.type, 'expense');
  assert.equal(p1.confidence, 'high');

  const p2 = parseNaturalLanguageTransaction('Freelance payout 12.5k today', '2026-06-15');
  assert.equal(p2.amountPaise, 1_250_000);
  assert.equal(p2.type, 'income');
  assert.equal(p2.category, 'Income');
  assert.equal(p2.date, '2026-06-15');
});

test('Financial Health Score (0-100) and Affordability Pre-Purchase Simulator', () => {
  const today = '2026-06-15';
  const demo = buildDemoDataset(today);
  const personalTxs = demo.transactions.filter((t) => (t.workspace ?? 'personal') === 'personal');

  const health = calculateFinancialHealthScore({
    transactions: personalTxs,
    subscriptions: demo.subscriptions,
    budgets: demo.budgets,
    today,
  });
  assert.ok(health.score >= 0 && health.score <= 100);
  assert.equal(health.fiftyThirtyTwenty.hasIncome, true);

  // Small safe purchase vs huge budget-breaking purchase
  const smallSim = simulatePurchaseAffordability({
    amountPaise: rupeesToPaise(200),
    category: 'Travel',
    transactions: personalTxs,
    subscriptions: demo.subscriptions,
    budgets: demo.budgets,
    today,
  });
  const hugeSim = simulatePurchaseAffordability({
    amountPaise: rupeesToPaise(80_000),
    category: 'Shopping',
    transactions: personalTxs,
    subscriptions: demo.subscriptions,
    budgets: demo.budgets,
    today,
  });
  assert.equal(hugeSim.verdict, 'risk');
  assert.equal(hugeSim.nextMonthCarryOverDeltaPaise, -rupeesToPaise(80_000));
  assert.ok(smallSim.afterSafeDailyPaise! >= hugeSim.afterSafeDailyPaise!);
});

test('Subscription Waste Analyzer, RFC-5545 .ics Export, Auto-Detection & Nice Chart Ticks', () => {
  const subs: Subscription[] = [
    { id: 's1', name: 'Netflix', amountPaise: 64_900, cycle: 'monthly', category: 'Bills', nextRenewalDate: '2026-06-18', billingDay: 18, status: 'active', paidRenewalDates: [] },
    { id: 's2', name: 'Spotify', amountPaise: 11_900, cycle: 'monthly', category: 'Bills', nextRenewalDate: '2026-06-20', billingDay: 20, status: 'active', paidRenewalDates: [] },
    { id: 's3', name: 'Paused Gym', amountPaise: 200_000, cycle: 'monthly', category: 'Other', nextRenewalDate: '2026-06-25', billingDay: 25, status: 'paused', paidRenewalDates: [] },
  ];

  const waste = analyzeSubscriptionWaste(subs);
  assert.equal(waste.duplicateCategories.length, 1);
  assert.equal(waste.duplicateCategories[0].category, 'Bills');
  assert.equal(waste.duplicateCategories[0].count, 2);
  assert.equal(waste.pausedAnnualSavingsPaise, 2_400_000);

  const ics = generateRenewalsIcs(subs);
  assert.ok(ics.startsWith('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('Netflix'));
  assert.ok(!ics.includes('Paused Gym'), 'Paused subscriptions should not emit .ics reminders');
  assert.ok(ics.includes('TRIGGER:-P3D'));

  // Recurring Expense Auto-Detection
  const recurringTxs: Transaction[] = [
    { id: 'r1', date: '2026-04-08', type: 'expense', category: 'Bills', amountPaise: 99_900, note: 'Airtel Postpaid Family', recurring: false },
    { id: 'r2', date: '2026-05-08', type: 'expense', category: 'Bills', amountPaise: 99_900, note: 'Airtel Postpaid Family', recurring: false },
    { id: 'r3', date: '2026-06-08', type: 'expense', category: 'Bills', amountPaise: 99_900, note: 'Airtel Postpaid Family', recurring: false },
  ];
  const detected = detectPotentialSubscriptions(recurringTxs, subs);
  assert.equal(detected.length, 1);
  assert.equal(detected[0].suggestedName, 'Airtel Postpaid Family');
  assert.equal(detected[0].occurrences, 3);

  // Nice chart max tick
  assert.equal(computeNiceMaxTick(rupeesToPaise(87_400)), rupeesToPaise(100_000));
  assert.equal(computeNiceMaxTick(rupeesToPaise(21_000)), rupeesToPaise(25_000));
});

test('Demo Dataset Integrity, Merge Preservation, Scenario Presets & Forecast Invariant', () => {
  const today = '2026-06-15';
  const demo = buildDemoDataset(today);
  const personalTxs = demo.transactions.filter((t) => (t.workspace ?? 'personal') === 'personal');
  const balances = calculateAccountBalances(demo.accounts, personalTxs, 'personal');

  const cashAcc = balances.summaries.find((s) => s.account.kind === 'cash');
  assert.ok(cashAcc && cashAcc.currentBalancePaise >= 0, 'Demo Cash Wallet must have non-negative balance');

  const hdfcAcc = balances.summaries.find((s) => s.account.id === 'demo-acc-hdfc');
  assert.ok(hdfcAcc, 'HDFC account must exist');
  assert.equal(hdfcAcc.reconciliationDiscrepancyPaise, 0, 'HDFC reconciled balance must match live balance (0 discrepancy)');

  // Forecast invariant: projectedTotalPaise >= actualSpentPaise even on day 1 or with future transactions
  const forecast = calculateMonthEndForecast(personalTxs, demo.subscriptions, demo.budgets, today);
  assert.ok(forecast.projectedTotalPaise >= forecast.actualSpentPaise);

  // mergeDemoDataset preserves user-created business invoices & contacts
  const customInv = {
    id: 'user-inv-99',
    invoiceNumber: 'INV-2026-999',
    direction: 'receivable' as const,
    contactId: 'user-c-1',
    contactName: 'Custom Client',
    issueDate: today,
    dueDate: '2026-06-30',
    amountPaise: rupeesToPaise(50_000),
    status: 'sent' as const,
    note: 'Custom work',
  };
  const merged = mergeDemoDataset(
    {
      ...demo,
      business: {
        ...demo.business,
        invoices: [customInv, ...demo.business.invoices],
      },
    },
    today
  );
  assert.ok(
    merged.business.invoices.some((i) => i.id === 'user-inv-99'),
    'mergeDemoDataset must preserve user-added business invoices'
  );

  // Scenario presets
  const emptyPreset = buildScenarioDataset('empty', today);
  assert.equal(emptyPreset.transactions.length, 0);
  const crisisPreset = buildScenarioDataset('overspend', today);
  const crisisTxs = crisisPreset.transactions.filter((t) => (t.workspace ?? 'personal') === 'personal');
  const crisisForecast = calculateMonthEndForecast(crisisTxs, crisisPreset.subscriptions, crisisPreset.budgets, today);
  assert.equal(crisisForecast.isEarlyOverspendWarning, true);
});



