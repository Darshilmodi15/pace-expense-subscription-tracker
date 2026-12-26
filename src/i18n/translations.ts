import type { ExpenseCategory, LanguageCode, TransactionCategory } from '../domain/types';

export interface TranslationDictionary {
  // Navigation & Global
  navOverview: string;
  navTransactions: string;
  navAccounts: string;
  navSubscriptions: string;
  navBills: string;
  navGoals: string;
  navBudgets: string;
  navAnalytics: string;
  navCalendar: string;
  navReports: string;
  navBusinessOverview: string;
  navBusinessApprovals: string;
  navBusinessInvoices: string;
  navBusinessTeam: string;
  navSettings: string;
  navMore: string;
  transfer: string;
  catTransfer: string;
  addTransaction: string;
  addSubscription: string;
  shortcutHint: string;
  save: string;
  cancel: string;
  delete: string;
  edit: string;
  confirm: string;
  close: string;
  undo: string;
  reset: string;
  search: string;
  exportCsv: string;
  importCsv: string;
  all: string;
  expense: string;
  income: string;
  recurring: string;
  oneTime: string;
  active: string;
  paused: string;
  monthly: string;
  yearly: string;
  todayLabel: string;
  simulatedDateBadge: string;
  noBudgetSet: string;
  setBudgetNow: string;

  // Categories
  catFood: string;
  catTravel: string;
  catRent: string;
  catShopping: string;
  catBills: string;
  catOther: string;
  catIncome: string;

  // Overview
  overviewTitle: string;
  overviewSubtitle: string;
  safeToSpendTitle: string;
  perDayRemaining: string;
  cautiousDailyLabel: string;
  cautiousHelper: string;
  daysLeftLabel: string;
  remainingBudgetLabel: string;
  spentThisMonthLabel: string;
  availableBudgetLabel: string;
  forecastTitle: string;
  earlyOverspendWarning: string;
  onTrackLabel: string;
  actualLabel: string;
  projectedLabel: string;
  budgetLabel: string;
  overByLabel: string;
  underByLabel: string;
  nonRecurringPaceLabel: string;
  recurringRecordedLabel: string;
  unpaidRenewalsLabel: string;
  budgetAlertsTitle: string;
  allBudgetsHealthy: string;
  monthlyBurnTitle: string;
  annualCommitmentLabel: string;
  activeCountLabel: string;
  upcomingRenewalsTitle: string;
  noUpcomingRenewals: string;
  insightTitle: string;
  recentTransactionsTitle: string;
  viewAll: string;
  noTransactionsYet: string;
  logFirstTransaction: string;

  // Budget statuses
  statusWarning: string;
  statusExceeded: string;
  statusOnTrack: string;
  statusNoBudget: string;

  // Renewal statuses
  overdueByDays: string;
  dueToday: string;
  dueInDays: string;
  renewsOn: string;
  markPaid: string;
  pause: string;
  resume: string;
  monthlySavingToast: string;
  subscriptionMarkedPaidToast: string;
  subscriptionResumedToast: string;
  notEligibleYet: string;

  // Transactions screen
  transactionsTitle: string;
  transactionsSubtitle: string;
  searchPlaceholder: string;
  filterType: string;
  filterCategory: string;
  dateFrom: string;
  dateTo: string;
  sortBy: string;
  sortDateDesc: string;
  sortDateAsc: string;
  sortAmountDesc: string;
  sortAmountAsc: string;
  clearFilters: string;
  filteredIncome: string;
  filteredExpenses: string;
  filteredNet: string;
  showingCount: string;
  noMatchingTransactions: string;
  linkedToSub: string;
  transactionDeletedToast: string;
  transactionRestoredToast: string;
  transactionSavedToast: string;

  // Transaction modal
  newTransactionTitle: string;
  editTransactionTitle: string;
  fieldDate: string;
  fieldType: string;
  fieldCategory: string;
  fieldAmount: string;
  fieldNote: string;
  fieldNotePlaceholder: string;
  fieldRecurring: string;
  fieldRecurringHelp: string;
  errValidDate: string;
  errPositiveAmount: string;
  errCategoryMismatch: string;

  // Subscriptions screen
  subscriptionsTitle: string;
  subscriptionsSubtitle: string;
  monthlyEquivalent: string;
  upcomingSevenDays: string;
  pausedSubscriptions: string;
  noSubscriptionsTitle: string;
  noSubscriptionsBody: string;
  addFirstSubscription: string;
  newSubscriptionTitle: string;
  editSubscriptionTitle: string;
  fieldSubName: string;
  fieldSubNamePlaceholder: string;
  fieldCycle: string;
  fieldNextRenewal: string;
  fieldStatus: string;
  errSubNameRequired: string;
  deleteSubConfirmTitle: string;
  deleteSubConfirmBody: string;
  subscriptionSavedToast: string;
  subscriptionDeletedToast: string;

  // Budgets screen
  budgetsTitle: string;
  budgetsSubtitle: string;
  overallMonthlyBudget: string;
  categoryBudgetsTitle: string;
  openingCarryOver: string;
  closingCarryOver: string;
  monthlyBase: string;
  availableTotal: string;
  carryOverHistoryTitle: string;
  carryOverExplainer: string;
  monthCol: string;
  openingCol: string;
  budgetCol: string;
  spentCol: string;
  closingCol: string;
  editBudgetAmount: string;
  saveBudgets: string;
  budgetsSavedToast: string;
  clearBudgetHint: string;

  // Analytics screen
  analyticsTitle: string;
  analyticsSubtitle: string;
  totalIncome: string;
  totalExpenses: string;
  netSavings: string;
  savingsRate: string;
  categoryBreakdownTitle: string;
  incomeVsExpenseTitle: string;
  topCategoriesTitle: string;
  vsLastMonth: string;
  noPrevMonthData: string;
  insightCategoryIncrease: string;
  insightCategoryDecrease: string;
  insightNewCategory: string;
  insightTopCategory: string;
  insightNoData: string;

  // Calendar screen
  calendarTitle: string;
  calendarSubtitle: string;
  calendarRenewalsLegend: string;
  calendarExpensesLegend: string;
  calendarIncomeLegend: string;
  selectedDayDetails: string;
  noEventsOnDay: string;
  scheduledRenewal: string;

  // CSV Modal
  csvImportTitle: string;
  csvImportSubtitle: string;
  csvColumnsRequired: string;
  csvChooseFile: string;
  csvPasteLabel: string;
  csvPastePlaceholder: string;
  csvPreviewAndImport: string;
  csvImportedCount: string;
  csvSkippedCount: string;
  csvRejectedCount: string;
  csvRejectionReasons: string;
  csvRowLabel: string;
  csvExportSuccess: string;

  // Settings screen
  settingsTitle: string;
  settingsSubtitle: string;
  appearanceSection: string;
  themeLabel: string;
  themeDark: string;
  themeLight: string;
  themeSystem: string;
  fontSizeLabel: string;
  fontSmall: string;
  fontDefault: string;
  fontLarge: string;
  fontExtraLarge: string;
  decreaseFont: string;
  increaseFont: string;
  languageSection: string;
  languageLabel: string;
  languageHelp: string;
  dateCurrencySection: string;
  simulatedTodayLabel: string;
  simulatedTodayHelp: string;
  useLiveIstToday: string;
  currencyLabel: string;
  currencyValue: string;
  dataManagementSection: string;
  loadDemoData: string;
  loadDemoHelp: string;
  exportBackupJson: string;
  importBackupJson: string;
  backupHelp: string;
  clearAllData: string;
  clearAllHelp: string;
  clearAllConfirmTitle: string;
  clearAllConfirmBody: string;
  restoreBackupConfirmTitle: string;
  restoreBackupConfirmBody: string;
  resetPreferences: string;
  aboutSection: string;
  appVersionLabel: string;
  aboutDescription: string;
  privacyTitle: string;
  privacyDescription: string;
  demoLoadedToast: string;
  dataClearedToast: string;
  prefsResetToast: string;
  backupExportedToast: string;
  backupRestoredToast: string;

  // Storage Error Banner
  storageCorruptTitle: string;
  storageBlockedTitle: string;
  storageQuotaTitle: string;
  downloadRawBackup: string;
  resetStorageStartFresh: string;
  dismissWarning: string;

  // v3.0 Landing, Top Bar, Tour, Simulator, Accounts, Bills, Goals, Reports, Business
  landingNavFeatures: string;
  landingNavBusiness: string;
  landingNavHowItWorks: string;
  landingStartTour: string;
  landingLaunchApp: string;
  landingHeroHeadline: string;
  landingHeroSubhead: string;
  landingHeroPrimaryCta: string;
  landingHeroSecondaryCta: string;
  landingScenarioLabel: string;
  scenarioHealthy: string;
  scenarioOverspend: string;
  scenarioRenewalStorm: string;
  scenarioEmpty: string;
  scenarioBusinessApprovals: string;
  personalWorkspace: string;
  businessWorkspace: string;
  privacyBlurOn: string;
  privacyBlurOff: string;
  startGuidedTour: string;
  affordabilityTitle: string;
  affordabilityCta: string;
  healthScoreTitle: string;
  timeTravelTitle: string;
  timeTravelReset: string;
  accountsTitle: string;
  accountsSubtitle: string;
  addAccount: string;
  recordTransfer: string;
  reconcileAccount: string;
  billsTitle: string;
  billsSubtitle: string;
  addBill: string;
  goalsTitle: string;
  goalsSubtitle: string;
  addGoal: string;
  reportsTitle: string;
  reportsSubtitle: string;
  downloadPdfReport: string;
  bizOverviewTitle: string;
  bizApprovalsTitle: string;
  bizInvoicesTitle: string;
  bizTeamTitle: string;
  commandPalettePlaceholder: string;
  notificationsTitle: string;
  demoHubLabel: string;
  tourNext: string;
  tourBack: string;
  tourSkip: string;
  tourFinish: string;
  reconcile: string;
  whatIfTitle: string;
  calendarHeatmapLegend: string;
  csvValidatePreview: string;
  csvConfirmImport: string;
  smartQuickAddLabel: string;
  smartQuickAddPlaceholder: string;
  smartApply: string;
  newGoal: string;
  addContribution: string;
  exportIcs: string;
  subscriptionWasteTitle: string;
  recurringDetectedTitle: string;
  trackAsSubscription: string;
  bulkSelected: string;
  bulkRecategorize: string;
  bulkExportSelected: string;
  bulkDelete: string;
}

const en: TranslationDictionary = {
  navOverview: 'Overview',
  navTransactions: 'Transactions',
  navAccounts: 'Accounts',
  navSubscriptions: 'Subscriptions',
  navBills: 'Bills',
  navGoals: 'Savings Goals',
  navBudgets: 'Budgets',
  navAnalytics: 'Analytics',
  navCalendar: 'Calendar',
  navReports: 'Reports',
  navBusinessOverview: 'Business Pulse',
  navBusinessApprovals: 'Approvals',
  navBusinessInvoices: 'Invoices & Contacts',
  navBusinessTeam: 'Team & Audit',
  navSettings: 'Settings',
  navMore: 'More',
  transfer: 'Transfer',
  catTransfer: 'Transfer',
  addTransaction: 'Add Transaction',
  addSubscription: 'Add Subscription',
  shortcutHint: 'Press N',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  edit: 'Edit',
  confirm: 'Confirm',
  close: 'Close',
  undo: 'Undo',
  reset: 'Reset',
  search: 'Search',
  exportCsv: 'Export CSV',
  importCsv: 'Import CSV',
  all: 'All',
  expense: 'Expense',
  income: 'Income',
  recurring: 'Recurring',
  oneTime: 'One-time',
  active: 'Active',
  paused: 'Paused',
  monthly: 'Monthly',
  yearly: 'Yearly',
  todayLabel: 'Today',
  simulatedDateBadge: 'Simulated date',
  noBudgetSet: 'No budget set',
  setBudgetNow: 'Set a budget',

  catFood: 'Food',
  catTravel: 'Travel',
  catRent: 'Rent',
  catShopping: 'Shopping',
  catBills: 'Bills',
  catOther: 'Other',
  catIncome: 'Income',

  overviewTitle: 'Financial Pulse',
  overviewSubtitle: 'Live daily runway, upcoming renewals, and month-end trajectory.',
  safeToSpendTitle: 'Safe to Spend Today',
  perDayRemaining: 'per day',
  cautiousDailyLabel: 'Cautious daily limit',
  cautiousHelper: 'After reserving {amount} for unpaid renewals due this month',
  daysLeftLabel: '{days} days left in month',
  remainingBudgetLabel: 'Remaining',
  spentThisMonthLabel: 'Spent this month',
  availableBudgetLabel: 'Available budget',
  forecastTitle: 'Month-End Forecast',
  earlyOverspendWarning: 'Early overspend warning',
  onTrackLabel: 'On track',
  actualLabel: 'Actual',
  projectedLabel: 'Projected',
  budgetLabel: 'Budget',
  overByLabel: 'Projected over by {amount}',
  underByLabel: 'Projected under by {amount}',
  nonRecurringPaceLabel: 'Non-recurring pace',
  recurringRecordedLabel: 'Recurring logged',
  unpaidRenewalsLabel: 'Unpaid renewals due',
  budgetAlertsTitle: 'Budget Alerts',
  allBudgetsHealthy: 'All budgets are currently below 80% usage.',
  monthlyBurnTitle: 'Monthly Subscription Burn',
  annualCommitmentLabel: '{amount} / year committed',
  activeCountLabel: '{count} active',
  upcomingRenewalsTitle: 'Upcoming Renewals',
  noUpcomingRenewals: 'No renewals due within the next 7 days.',
  insightTitle: 'Spending Insight',
  recentTransactionsTitle: 'Recent Transactions',
  viewAll: 'View all',
  noTransactionsYet: 'No transactions recorded yet.',
  logFirstTransaction: 'Add your first transaction',

  statusWarning: 'Warning (80%+)',
  statusExceeded: 'Exceeded',
  statusOnTrack: 'On track',
  statusNoBudget: 'Not set',

  overdueByDays: 'Overdue by {days}d',
  dueToday: 'Due today',
  dueInDays: 'Due in {days}d',
  renewsOn: 'Renews {date}',
  markPaid: 'Mark paid',
  pause: 'Pause',
  resume: 'Resume',
  monthlySavingToast: 'Paused {name} — saves {amount}/month',
  subscriptionMarkedPaidToast: 'Marked {name} paid and logged recurring expense.',
  subscriptionResumedToast: 'Resumed {name}.',
  notEligibleYet: 'Available within 7 days of renewal',

  transactionsTitle: 'Transactions',
  transactionsSubtitle: 'Log, search, filter, and audit every rupee in and out.',
  searchPlaceholder: 'Search notes or categories...',
  filterType: 'Type',
  filterCategory: 'Category',
  dateFrom: 'From date',
  dateTo: 'To date',
  sortBy: 'Sort',
  sortDateDesc: 'Newest first',
  sortDateAsc: 'Oldest first',
  sortAmountDesc: 'Highest amount',
  sortAmountAsc: 'Lowest amount',
  clearFilters: 'Clear filters',
  filteredIncome: 'Income',
  filteredExpenses: 'Expenses',
  filteredNet: 'Net',
  showingCount: '{count} transactions',
  noMatchingTransactions: 'No transactions match your current filters.',
  linkedToSub: 'Subscription renewal',
  transactionDeletedToast: 'Deleted transaction.',
  transactionRestoredToast: 'Transaction restored.',
  transactionSavedToast: 'Transaction saved.',

  newTransactionTitle: 'Add Transaction',
  editTransactionTitle: 'Edit Transaction',
  fieldDate: 'Date',
  fieldType: 'Type',
  fieldCategory: 'Category',
  fieldAmount: 'Amount (INR)',
  fieldNote: 'Note',
  fieldNotePlaceholder: 'e.g., Groceries at Blinkit, Metro pass',
  fieldRecurring: 'Recurring expense / income',
  fieldRecurringHelp: 'Recurring expenses are counted directly in month-end forecast without daily extrapolation.',
  errValidDate: 'Please enter a valid calendar date (YYYY-MM-DD).',
  errPositiveAmount: 'Enter a valid amount greater than ₹0.',
  errCategoryMismatch: 'Category must match the selected transaction type.',

  subscriptionsTitle: 'Subscriptions',
  subscriptionsSubtitle: 'Track recurring commitments and catch renewals before you get charged.',
  monthlyEquivalent: '{amount}/mo eq.',
  upcomingSevenDays: 'Due within 7 days & overdue',
  pausedSubscriptions: 'Paused subscriptions',
  noSubscriptionsTitle: 'No subscriptions tracked yet',
  noSubscriptionsBody: 'Add your monthly or yearly plans to monitor burn rate and renewal deadlines.',
  addFirstSubscription: 'Add first subscription',
  newSubscriptionTitle: 'Add Subscription',
  editSubscriptionTitle: 'Edit Subscription',
  fieldSubName: 'Service name',
  fieldSubNamePlaceholder: 'e.g., Netflix Premium, iCloud+',
  fieldCycle: 'Billing cycle',
  fieldNextRenewal: 'Next renewal date',
  fieldStatus: 'Status',
  errSubNameRequired: 'Please enter a subscription name.',
  deleteSubConfirmTitle: 'Delete subscription?',
  deleteSubConfirmBody: 'Remove "{name}" from your subscription list? Past logged transactions will remain.',
  subscriptionSavedToast: 'Subscription saved.',
  subscriptionDeletedToast: 'Subscription deleted.',

  budgetsTitle: 'Budgets & Carry-Over',
  budgetsSubtitle: 'Unused room rolls forward; overspending reduces next month automatically.',
  overallMonthlyBudget: 'Overall Monthly Budget',
  categoryBudgetsTitle: 'Category Budgets',
  openingCarryOver: 'Opening carry-over',
  closingCarryOver: 'Projected closing',
  monthlyBase: 'Monthly base',
  availableTotal: 'Available this month',
  carryOverHistoryTitle: 'Overall Carry-Over Ledger',
  carryOverExplainer: 'Derived live from your first month with data. Editing any past transaction recalculates all later months.',
  monthCol: 'Month',
  openingCol: 'Opening',
  budgetCol: 'Monthly',
  spentCol: 'Spent',
  closingCol: 'Closing',
  editBudgetAmount: 'Edit budgets',
  saveBudgets: 'Save budgets',
  budgetsSavedToast: 'Budgets updated.',
  clearBudgetHint: 'Leave blank to remove a budget limit.',

  analyticsTitle: 'Analytics',
  analyticsSubtitle: 'Understand category concentration, cash flow trends, and spending shifts.',
  totalIncome: 'Total Income',
  totalExpenses: 'Total Expenses',
  netSavings: 'Net Cash Flow',
  savingsRate: 'Savings rate',
  categoryBreakdownTitle: 'Category Breakdown',
  incomeVsExpenseTitle: 'Monthly Income vs Expenses',
  topCategoriesTitle: 'Top Spending Categories',
  vsLastMonth: 'vs last month',
  noPrevMonthData: 'No prior month spend',
  insightCategoryIncrease: 'You spent {percent}% more on {category} this month ({current} vs {previous} last month).',
  insightCategoryDecrease: 'You reduced {category} spending by {percent}% this month ({current} vs {previous} last month).',
  insightNewCategory: '{category} is your leading expense this month at {current}, with no spending recorded last month.',
  insightTopCategory: '{category} accounts for {percent}% of your monthly spending ({current}).',
  insightNoData: 'Add expenses this month to unlock tailored spending insights.',

  calendarTitle: 'Payment Calendar',
  calendarSubtitle: 'Visual schedule of upcoming subscription renewals and daily cash flow.',
  calendarRenewalsLegend: 'Subscription renewal',
  calendarExpensesLegend: 'Expense logged',
  calendarIncomeLegend: 'Income logged',
  selectedDayDetails: 'Activity on {date}',
  noEventsOnDay: 'No transactions or renewals scheduled on this day.',
  scheduledRenewal: 'Scheduled renewal',

  csvImportTitle: 'Import Transactions CSV',
  csvImportSubtitle: 'Upload or paste CSV rows to bulk-import non-recurring transactions.',
  csvColumnsRequired: 'Required exact header order: date,type,category,amount,note',
  csvChooseFile: 'Choose CSV file',
  csvPasteLabel: 'Or paste CSV content',
  csvPastePlaceholder: 'date,type,category,amount,note\n2026-06-10,expense,Food,350,"Coffee, sandwich"',
  csvPreviewAndImport: 'Validate & Import',
  csvImportedCount: 'Imported',
  csvSkippedCount: 'Skipped duplicates',
  csvRejectedCount: 'Rejected rows',
  csvRejectionReasons: 'Rejection details',
  csvRowLabel: 'Row {row}',
  csvExportSuccess: 'CSV downloaded.',

  settingsTitle: 'Settings',
  settingsSubtitle: 'Personalize appearance, language, simulated date, and local backups.',
  appearanceSection: 'Appearance & Accessibility',
  themeLabel: 'Theme',
  themeDark: 'Dark',
  themeLight: 'Light',
  themeSystem: 'System',
  fontSizeLabel: 'Text size',
  fontSmall: 'Small',
  fontDefault: 'Default',
  fontLarge: 'Large',
  fontExtraLarge: 'Extra Large',
  decreaseFont: 'Decrease text size',
  increaseFont: 'Increase text size',
  languageSection: 'Language',
  languageLabel: 'Interface language',
  languageHelp: 'Translates the interface while keeping PACE branding and your personal notes untouched.',
  dateCurrencySection: 'Date & Currency',
  simulatedTodayLabel: 'Simulated "Today" date',
  simulatedTodayHelp: 'Drives Safe-to-Spend, renewal urgency, carry-over, and month-end forecast. Default is live Asia/Kolkata (IST) date.',
  useLiveIstToday: 'Use live IST today',
  currencyLabel: 'Currency format',
  currencyValue: 'INR (₹) · Indian number grouping · Integer paise',
  dataManagementSection: 'Data & Backups',
  loadDemoData: 'Load Demo Data',
  loadDemoHelp: 'Populate realistic multi-month Indian finance data relative to today. Loading twice never duplicates.',
  exportBackupJson: 'Export JSON Backup',
  importBackupJson: 'Restore JSON Backup',
  backupHelp: 'Download or restore your complete PACE ledger, subscriptions, and budgets.',
  clearAllData: 'Clear All Data',
  clearAllHelp: 'Permanently delete all transactions, subscriptions, and budgets from this browser.',
  clearAllConfirmTitle: 'Clear all data?',
  clearAllConfirmBody: 'This will erase all transactions, subscriptions, and budgets stored locally. Consider exporting a JSON backup first.',
  restoreBackupConfirmTitle: 'Restore backup?',
  restoreBackupConfirmBody: 'Replace your current local data with {txCount} transactions and {subCount} subscriptions from this backup?',
  resetPreferences: 'Reset preferences to defaults',
  aboutSection: 'About PACE',
  appVersionLabel: 'Version',
  aboutDescription: 'PACE is a static, local-first expense and subscription command center designed to warn you before you overspend or get charged for a forgotten renewal.',
  privacyTitle: '100% Local & Private',
  privacyDescription: 'All financial records stay exclusively inside your browser localStorage. No servers, accounts, tracking, or external APIs.',
  demoLoadedToast: 'Demo data loaded.',
  dataClearedToast: 'All local data cleared.',
  prefsResetToast: 'Preferences reset to defaults.',
  backupExportedToast: 'JSON backup downloaded.',
  backupRestoredToast: 'Backup restored successfully.',

  storageCorruptTitle: 'Saved browser data appears corrupted',
  storageBlockedTitle: 'Browser storage is blocked',
  storageQuotaTitle: 'Browser storage quota exceeded',
  downloadRawBackup: 'Download raw data',
  resetStorageStartFresh: 'Reset & load demo',
  dismissWarning: 'Dismiss',

  landingNavFeatures: 'Features',
  landingNavBusiness: 'Business',
  landingNavHowItWorks: 'How It Works',
  landingStartTour: 'Start 60s Tour',
  landingLaunchApp: 'Launch Live App',
  landingHeroHeadline: 'Warn yourself before you overspend or get charged.',
  landingHeroSubhead: 'Real-time Safe-to-Spend daily runway, dynamic carry-over budgets, 7-day renewal radar, and business approvals — 100% private in your browser.',
  landingHeroPrimaryCta: 'Launch Live Workspace (Pre-Loaded Demo)',
  landingHeroSecondaryCta: 'Start 60-Second Interactive Guided Tour',
  landingScenarioLabel: 'Instant Sandbox Scenarios:',
  scenarioHealthy: 'Healthy Month',
  scenarioOverspend: 'Overspend Crisis',
  scenarioRenewalStorm: 'Renewal Storm',
  scenarioEmpty: 'Empty State',
  scenarioBusinessApprovals: 'Business Approvals',
  personalWorkspace: 'Personal',
  businessWorkspace: 'Business',
  privacyBlurOn: 'Privacy blur on',
  privacyBlurOff: 'Privacy blur off',
  startGuidedTour: 'Tour',
  affordabilityTitle: 'Can I Afford This?',
  affordabilityCta: 'Can I Afford This?',
  healthScoreTitle: 'Financial Health Score',
  timeTravelTitle: 'Date Time-Travel',
  timeTravelReset: 'Reset to Live IST',
  accountsTitle: 'Accounts & Net Worth',
  accountsSubtitle: 'Track bank balances, cash wallets, credit cards, internal transfers, and statement reconciliation.',
  addAccount: 'Add Account',
  recordTransfer: 'Transfer',
  reconcileAccount: 'Reconcile',
  billsTitle: 'Bills & Scheduled Payables',
  billsSubtitle: 'Never miss recurring utility bills, society dues, or statutory remittances.',
  addBill: 'Add Bill',
  goalsTitle: 'Savings Goals',
  goalsSubtitle: 'Track emergency reserves, travel funds, and major milestones with monthly pace guidance.',
  addGoal: 'Add Goal',
  reportsTitle: 'Financial Reports & Exports',
  reportsSubtitle: 'Generate executive PDF statements, CSV ledgers, and full JSON backups.',
  downloadPdfReport: 'Download PDF Statement',
  bizOverviewTitle: 'Business Financial Pulse',
  bizApprovalsTitle: 'Expense Approvals & Controls',
  bizInvoicesTitle: 'Invoices, Receivables & Contacts',
  bizTeamTitle: 'Team Roles & Immutable Audit Log',
  commandPalettePlaceholder: 'Search transactions, actions, or jump to screen...',
  notificationsTitle: 'Alerts & Notifications',
  demoHubLabel: 'Demo Hub',
  tourNext: 'Next',
  tourBack: 'Back',
  tourSkip: 'Skip',
  tourFinish: 'Finish Tour',
  reconcile: 'Reconcile',
  whatIfTitle: 'What-If Budget Reallocation Simulator',
  calendarHeatmapLegend: 'Shading shows daily spend vs Safe-to-Spend',
  csvValidatePreview: 'Validate & Preview',
  csvConfirmImport: 'Confirm Import ({count} rows)',
  smartQuickAddLabel: 'Smart Quick-Add (Natural Language)',
  smartQuickAddPlaceholder: 'Try: "Swiggy 450 yesterday" or "Uber 320 today"',
  smartApply: 'Apply',
  newGoal: 'New Goal',
  addContribution: 'Add Contribution',
  exportIcs: 'Export .ICS',
  subscriptionWasteTitle: 'Subscription Waste & Annualized Impact',
  recurringDetectedTitle: 'Unlisted Recurring Expenses Detected',
  trackAsSubscription: 'Track as Subscription',
  bulkSelected: '{count} selected',
  bulkRecategorize: 'Re-categorize',
  bulkExportSelected: 'Export Selected',
  bulkDelete: 'Delete Selected',
};

const hi: TranslationDictionary = {
  navOverview: 'सारांश',
  navTransactions: 'लेन-देन',
  navAccounts: 'खाते',
  navSubscriptions: 'सब्सक्रिप्शन',
  navBills: 'बिल',
  navGoals: 'बचत लक्ष्य',
  navBudgets: 'बजट',
  navAnalytics: 'विश्लेषण',
  navCalendar: 'कैलेंडर',
  navReports: 'रिपोर्ट्स',
  navBusinessOverview: 'व्यापार सारांश',
  navBusinessApprovals: 'स्वीकृतियाँ',
  navBusinessInvoices: 'इनवॉइस और संपर्क',
  navBusinessTeam: 'टीम और ऑडिट',
  navSettings: 'सेटिंग्स',
  navMore: 'अधिक',
  transfer: 'ट्रांसफर',
  catTransfer: 'ट्रांसफर',
  addTransaction: 'लेन-देन जोड़ें',
  addSubscription: 'सब्सक्रिप्शन जोड़ें',
  shortcutHint: 'N दबाएँ',
  save: 'सहेजें',
  cancel: 'रद्द करें',
  delete: 'हटाएँ',
  edit: 'संपादित करें',
  confirm: 'पुष्टि करें',
  close: 'बंद करें',
  undo: 'वापस लाएँ',
  reset: 'रीसेट',
  search: 'खोजें',
  exportCsv: 'CSV निर्यात',
  importCsv: 'CSV आयात',
  all: 'सभी',
  expense: 'खर्च',
  income: 'आय',
  recurring: 'नियमित',
  oneTime: 'एक बार',
  active: 'सक्रिय',
  paused: 'रोका हुआ',
  monthly: 'मासिक',
  yearly: 'वार्षिक',
  todayLabel: 'आज',
  simulatedDateBadge: 'सिम्युलेटेड तिथि',
  noBudgetSet: 'कोई बजट सेट नहीं',
  setBudgetNow: 'बजट सेट करें',

  catFood: 'भोजन',
  catTravel: 'यात्रा',
  catRent: 'किराया',
  catShopping: 'खरीदारी',
  catBills: 'बिल',
  catOther: 'अन्य',
  catIncome: 'आय',

  overviewTitle: 'वित्तीय स्थिति',
  overviewSubtitle: 'दैनिक सुरक्षित खर्च सीमा, आगामी नवीनीकरण और माह-अंत अनुमान।',
  safeToSpendTitle: 'आज खर्च करने योग्य राशि',
  perDayRemaining: 'प्रति दिन',
  cautiousDailyLabel: 'सतर्क दैनिक सीमा',
  cautiousHelper: 'इस माह देय {amount} नवीनीकरण सुरक्षित रखने के बाद',
  daysLeftLabel: 'माह में {days} दिन शेष',
  remainingBudgetLabel: 'शेष बजट',
  spentThisMonthLabel: 'इस माह खर्च',
  availableBudgetLabel: 'उपलब्ध बजट',
  forecastTitle: 'माह-अंत खर्च अनुमान',
  earlyOverspendWarning: 'अधिक खर्च की पूर्व चेतावनी',
  onTrackLabel: 'नियंत्रण में',
  actualLabel: 'वास्तविक',
  projectedLabel: 'अनुमानित',
  budgetLabel: 'बजट',
  overByLabel: 'बजट से {amount} अधिक संभावित',
  underByLabel: 'बजट के भीतर {amount} बचत संभावित',
  nonRecurringPaceLabel: 'गैर-नियमित गति',
  recurringRecordedLabel: 'दर्ज नियमित खर्च',
  unpaidRenewalsLabel: 'देय नवीनीकरण',
  budgetAlertsTitle: 'बजट चेतावनियाँ',
  allBudgetsHealthy: 'सभी बजट अभी 80% सीमा से नीचे हैं।',
  monthlyBurnTitle: 'मासिक सब्सक्रिप्शन खर्च',
  annualCommitmentLabel: '{amount} / वर्ष प्रतिबद्ध',
  activeCountLabel: '{count} सक्रिय',
  upcomingRenewalsTitle: 'आगामी नवीनीकरण',
  noUpcomingRenewals: 'अगले 7 दिनों में कोई नवीनीकरण देय नहीं है।',
  insightTitle: 'खर्च अंतर्दृष्टि',
  recentTransactionsTitle: 'हालिया लेन-देन',
  viewAll: 'सभी देखें',
  noTransactionsYet: 'अभी कोई लेन-देन दर्ज नहीं है।',
  logFirstTransaction: 'पहला लेन-देन जोड़ें',

  statusWarning: 'चेतावनी (80%+)',
  statusExceeded: 'सीमा पार',
  statusOnTrack: 'नियंत्रण में',
  statusNoBudget: 'सेट नहीं',

  overdueByDays: '{days} दिन विलंबित',
  dueToday: 'आज देय',
  dueInDays: '{days} दिन में देय',
  renewsOn: 'नवीनीकरण {date}',
  markPaid: 'भुगतान दर्ज करें',
  pause: 'रोकें',
  resume: 'पुनः शुरू करें',
  monthlySavingToast: '{name} रोका गया — प्रति माह {amount} की बचत',
  subscriptionMarkedPaidToast: '{name} भुगतान दर्ज किया गया और नियमित खर्च जोड़ा गया।',
  subscriptionResumedToast: '{name} फिर से सक्रिय किया गया।',
  notEligibleYet: 'नवीनीकरण के 7 दिनों के भीतर उपलब्ध',

  transactionsTitle: 'लेन-देन',
  transactionsSubtitle: 'हर आय और खर्च को जोड़ें, खोजें, फ़िल्टर करें और जाँचें।',
  searchPlaceholder: 'नोट या श्रेणी खोजें...',
  filterType: 'प्रकार',
  filterCategory: 'श्रेणी',
  dateFrom: 'प्रारंभ तिथि',
  dateTo: 'अंतिम तिथि',
  sortBy: 'क्रमबद्ध करें',
  sortDateDesc: 'नवीनतम पहले',
  sortDateAsc: 'पुराने पहले',
  sortAmountDesc: 'अधिकतम राशि',
  sortAmountAsc: 'न्यूनतम राशि',
  clearFilters: 'फ़िल्टर हटाएँ',
  filteredIncome: 'आय',
  filteredExpenses: 'खर्च',
  filteredNet: 'शुद्ध',
  showingCount: '{count} लेन-देन',
  noMatchingTransactions: 'आपके फ़िल्टर से कोई लेन-देन मेल नहीं खाता।',
  linkedToSub: 'सब्सक्रिप्शन नवीनीकरण',
  transactionDeletedToast: 'लेन-देन हटाया गया।',
  transactionRestoredToast: 'लेन-देन वापस लाया गया।',
  transactionSavedToast: 'लेन-देन सहेजा गया।',

  newTransactionTitle: 'नया लेन-देन जोड़ें',
  editTransactionTitle: 'लेन-देन संपादित करें',
  fieldDate: 'तिथि',
  fieldType: 'प्रकार',
  fieldCategory: 'श्रेणी',
  fieldAmount: 'राशि (INR)',
  fieldNote: 'नोट',
  fieldNotePlaceholder: 'उदा., किराना, मेट्रो कार्ड',
  fieldRecurring: 'नियमित खर्च / आय',
  fieldRecurringHelp: 'नियमित खर्च माह-अंत अनुमान में सीधे जुड़ते हैं और दैनिक गति से गुणा नहीं होते।',
  errValidDate: 'कृपया सही कैलेंडर तिथि (YYYY-MM-DD) दर्ज करें।',
  errPositiveAmount: '₹0 से अधिक की वैध राशि दर्ज करें।',
  errCategoryMismatch: 'श्रेणी चुने हुए लेन-देन प्रकार से मेल खानी चाहिए।',

  subscriptionsTitle: 'सब्सक्रिप्शन',
  subscriptionsSubtitle: 'नियमित योजनाओं पर नज़र रखें और चार्ज कटने से पहले सतर्क रहें।',
  monthlyEquivalent: '{amount}/माह समतुल्य',
  upcomingSevenDays: '7 दिनों में देय और विलंबित',
  pausedSubscriptions: 'रोके गए सब्सक्रिप्शन',
  noSubscriptionsTitle: 'अभी कोई सब्सक्रिप्शन नहीं है',
  noSubscriptionsBody: 'मासिक या वार्षिक प्लान जोड़कर खर्च और नवीनीकरण तिथियाँ ट्रैक करें।',
  addFirstSubscription: 'पहला सब्सक्रिप्शन जोड़ें',
  newSubscriptionTitle: 'सब्सक्रिप्शन जोड़ें',
  editSubscriptionTitle: 'सब्सक्रिप्शन संपादित करें',
  fieldSubName: 'सेवा का नाम',
  fieldSubNamePlaceholder: 'उदा., Netflix Premium, iCloud+',
  fieldCycle: 'बिलिंग चक्र',
  fieldNextRenewal: 'अगली नवीनीकरण तिथि',
  fieldStatus: 'स्थिति',
  errSubNameRequired: 'कृपया सब्सक्रिप्शन का नाम दर्ज करें।',
  deleteSubConfirmTitle: 'सब्सक्रिप्शन हटाएँ?',
  deleteSubConfirmBody: 'क्या "{name}" को सूची से हटाएँ? पुराने लेन-देन सुरक्षित रहेंगे।',
  subscriptionSavedToast: 'सब्सक्रिप्शन सहेजा गया।',
  subscriptionDeletedToast: 'सब्सक्रिप्शन हटाया गया।',

  budgetsTitle: 'बजट और कैरी-ओवर',
  budgetsSubtitle: 'बचा हुआ बजट अगले माह जुड़ता है; अतिरिक्त खर्च अगले माह से घटता है।',
  overallMonthlyBudget: 'कुल मासिक बजट',
  categoryBudgetsTitle: 'श्रेणी अनुसार बजट',
  openingCarryOver: 'प्रारंभिक कैरी-ओवर',
  closingCarryOver: 'अनुमानित शेष',
  monthlyBase: 'मासिक आधार',
  availableTotal: 'इस माह उपलब्ध',
  carryOverHistoryTitle: 'कुल कैरी-ओवर बहीखाता',
  carryOverExplainer: 'आपके पहले डेटा माह से लाइव गणना। कोई पुराना लेन-देन बदलने पर आगे के सभी माह पुनः गणना होते हैं।',
  monthCol: 'माह',
  openingCol: 'प्रारंभिक',
  budgetCol: 'मासिक',
  spentCol: 'खर्च',
  closingCol: 'समापन',
  editBudgetAmount: 'बजट संपादित करें',
  saveBudgets: 'बजट सहेजें',
  budgetsSavedToast: 'बजट अपडेट किया गया।',
  clearBudgetHint: 'सीमा हटाने के लिए खाली छोड़ दें।',

  analyticsTitle: 'विश्लेषण',
  analyticsSubtitle: 'श्रेणी खर्च वितरण, मासिक आय बनाम खर्च और रुझान समझें।',
  totalIncome: 'कुल आय',
  totalExpenses: 'कुल खर्च',
  netSavings: 'शुद्ध नकदी प्रवाह',
  savingsRate: 'बचत दर',
  categoryBreakdownTitle: 'श्रेणी अनुसार खर्च',
  incomeVsExpenseTitle: 'मासिक आय बनाम खर्च',
  topCategoriesTitle: 'शीर्ष खर्च श्रेणियाँ',
  vsLastMonth: 'पिछले माह से',
  noPrevMonthData: 'पिछले माह खर्च नहीं',
  insightCategoryIncrease: 'आपने इस माह {category} पर {percent}% अधिक खर्च किया ({current} बनाम पिछले माह {previous})।',
  insightCategoryDecrease: 'आपने इस माह {category} का खर्च {percent}% कम किया ({current} बनाम पिछले माह {previous})।',
  insightNewCategory: 'इस माह {category} आपका प्रमुख खर्च ({current}) है; पिछले माह इसमें कोई खर्च नहीं था।',
  insightTopCategory: 'इस माह आपके कुल खर्च का {percent}% हिस्सा {category} ({current}) में है।',
  insightNoData: 'विश्लेषण अंतर्दृष्टि देखने के लिए इस माह के खर्च जोड़ें।',

  calendarTitle: 'भुगतान कैलेंडर',
  calendarSubtitle: 'आगामी सब्सक्रिप्शन नवीनीकरण और दैनिक लेन-देन की समय-सारणी।',
  calendarRenewalsLegend: 'सब्सक्रिप्शन नवीनीकरण',
  calendarExpensesLegend: 'दर्ज खर्च',
  calendarIncomeLegend: 'दर्ज आय',
  selectedDayDetails: '{date} की गतिविधि',
  noEventsOnDay: 'इस दिन कोई लेन-देन या नवीनीकरण नहीं है।',
  scheduledRenewal: 'निर्धारित नवीनीकरण',

  csvImportTitle: 'लेन-देन CSV आयात करें',
  csvImportSubtitle: 'गैर-नियमित लेन-देन एक साथ आयात करने के लिए CSV चुनें या पेस्ट करें।',
  csvColumnsRequired: 'आवश्यक स्तंभ क्रम: date,type,category,amount,note',
  csvChooseFile: 'CSV फ़ाइल चुनें',
  csvPasteLabel: 'या CSV सामग्री पेस्ट करें',
  csvPastePlaceholder: 'date,type,category,amount,note\n2026-06-10,expense,Food,350,"Coffee, sandwich"',
  csvPreviewAndImport: 'जाँचें और आयात करें',
  csvImportedCount: 'आयात किए गए',
  csvSkippedCount: 'डुप्लिकेट छोड़े गए',
  csvRejectedCount: 'अस्वीकृत पंक्तियाँ',
  csvRejectionReasons: 'अस्वीकृति के कारण',
  csvRowLabel: 'पंक्ति {row}',
  csvExportSuccess: 'CSV डाउनलोड हो गई।',

  settingsTitle: 'सेटिंग्स',
  settingsSubtitle: 'थीम, फ़ॉन्ट आकार, भाषा, सिम्युलेटेड तिथि और बैकअप प्रबंधित करें।',
  appearanceSection: 'रूप और सुगमता',
  themeLabel: 'थीम',
  themeDark: 'डार्क',
  themeLight: 'लाइट',
  themeSystem: 'सिस्टम',
  fontSizeLabel: 'फ़ॉन्ट आकार',
  fontSmall: 'छोटा',
  fontDefault: 'सामान्य',
  fontLarge: 'बड़ा',
  fontExtraLarge: 'अतिरिक्त बड़ा',
  decreaseFont: 'फ़ॉन्ट छोटा करें',
  increaseFont: 'फ़ॉन्ट बड़ा करें',
  languageSection: 'भाषा',
  languageLabel: 'इंटरफ़ेस भाषा',
  languageHelp: 'PACE ब्रांड नाम और आपके निजी नोट्स बदले बिना पूरा इंटरफ़ेस अनुवादित होता है।',
  dateCurrencySection: 'तिथि और मुद्रा',
  simulatedTodayLabel: 'सिम्युलेटेड "आज" की तिथि',
  simulatedTodayHelp: 'दैनिक सीमा, नवीनीकरण, कैरी-ओवर और अनुमान इसी तिथि से चलते हैं। डिफ़ॉल्ट लाइव IST तिथि है।',
  useLiveIstToday: 'लाइव IST तिथि उपयोग करें',
  currencyLabel: 'मुद्रा प्रारूप',
  currencyValue: 'INR (₹) · भारतीय संख्या प्रारूप · पूर्णांक पैसे',
  dataManagementSection: 'डेटा और बैकअप',
  loadDemoData: 'डेमो डेटा लोड करें',
  loadDemoHelp: 'आज के अनुसार कई महीनों का यथार्थवादी डेटा लोड करें। दोबारा लोड करने पर डुप्लिकेट नहीं बनता।',
  exportBackupJson: 'JSON बैकअप निर्यात करें',
  importBackupJson: 'JSON बैकअप पुनर्स्थापित करें',
  backupHelp: 'अपने पूरे PACE डेटा को सुरक्षित रखें या पुनर्स्थापित करें।',
  clearAllData: 'सभी डेटा हटाएँ',
  clearAllHelp: 'इस ब्राउज़र से सभी लेन-देन, सब्सक्रिप्शन और बजट स्थायी रूप से हटाएँ।',
  clearAllConfirmTitle: 'सभी डेटा हटाएँ?',
  clearAllConfirmBody: 'यह स्थानीय रूप से सहेजे गए सभी लेन-देन, सब्सक्रिप्शन और बजट मिटा देगा। पहले बैकअप लेना बेहतर होगा।',
  restoreBackupConfirmTitle: 'बैकअप पुनर्स्थापित करें?',
  restoreBackupConfirmBody: 'क्या वर्तमान डेटा को इस बैकअप के {txCount} लेन-देन और {subCount} सब्सक्रिप्शन से बदलें?',
  resetPreferences: 'प्राथमिकताएँ डिफ़ॉल्ट पर रीसेट करें',
  aboutSection: 'PACE के बारे में',
  appVersionLabel: 'संस्करण',
  aboutDescription: 'PACE एक स्थानीय और तेज़ व्यक्तिगत वित्त ऐप है जो आपको अतिरिक्त खर्च या भूले हुए सब्सक्रिप्शन से पहले चेतावनी देता है।',
  privacyTitle: '100% स्थानीय और निजी',
  privacyDescription: 'आपका पूरा वित्तीय डेटा केवल आपके ब्राउज़र के localStorage में रहता है। कोई सर्वर या लॉगिन नहीं।',
  demoLoadedToast: 'डेमो डेटा लोड किया गया।',
  dataClearedToast: 'सभी स्थानीय डेटा हटा दिया गया।',
  prefsResetToast: 'प्राथमिकताएँ रीसेट की गईं।',
  backupExportedToast: 'JSON बैकअप डाउनलोड हुआ।',
  backupRestoredToast: 'बैकअप सफलतापूर्वक पुनर्स्थापित हुआ।',

  storageCorruptTitle: 'सहेजा गया डेटा क्षतिग्रस्त प्रतीत होता है',
  storageBlockedTitle: 'ब्राउज़र स्टोरेज अवरुद्ध है',
  storageQuotaTitle: 'ब्राउज़र स्टोरेज भर गया है',
  downloadRawBackup: 'कच्चा डेटा डाउनलोड करें',
  resetStorageStartFresh: 'रीसेट करें और डेमो लोड करें',
  dismissWarning: 'बंद करें',

  landingNavFeatures: 'विशेषताएँ',
  landingNavBusiness: 'व्यापार',
  landingNavHowItWorks: 'कैसे काम करता है',
  landingStartTour: '60 सेकंड टूर',
  landingLaunchApp: 'लाइव ऐप खोलें',
  landingHeroHeadline: 'अधिक खर्च या भूले हुए सब्सक्रिप्शन चार्ज से पहले खुद को सतर्क करें।',
  landingHeroSubhead: 'लाइव दैनिक खर्च सीमा, डायनामिक कैरी-ओवर बजट, 7-दिन नवीनीकरण रडार और व्यापार स्वीकृतियाँ — 100% आपके ब्राउज़र में निजी।',
  landingHeroPrimaryCta: 'लाइव वर्कस्पेस खोलें (डेमो डेटा सहित)',
  landingHeroSecondaryCta: '60-सेकंड इंटरैक्टिव गाइडेड टूर शुरू करें',
  landingScenarioLabel: 'तुरंत सैंडबॉक्स परिदृश्य:',
  scenarioHealthy: 'संतुलित माह',
  scenarioOverspend: 'अधिक खर्च संकट',
  scenarioRenewalStorm: 'नवीनीकरण तूफ़ान',
  scenarioEmpty: 'खाली अवस्था',
  scenarioBusinessApprovals: 'व्यापार स्वीकृतियाँ',
  personalWorkspace: 'व्यक्तिगत',
  businessWorkspace: 'व्यापार',
  privacyBlurOn: 'गोपनीयता धुंधला चालू',
  privacyBlurOff: 'गोपनीयता धुंधला बंद',
  startGuidedTour: 'टूर',
  affordabilityTitle: 'क्या मैं यह खर्च उठा सकता हूँ?',
  affordabilityCta: 'क्या मैं यह ले सकता हूँ?',
  healthScoreTitle: 'वित्तीय स्वास्थ्य स्कोर',
  timeTravelTitle: 'तिथि टाइम-ट्रैवल',
  timeTravelReset: 'लाइव IST पर रीसेट करें',
  accountsTitle: 'खाते और नेट वर्थ',
  accountsSubtitle: 'बैंक खाते, नकद वॉलेट, क्रेडिट कार्ड, आंतरिक ट्रांसफर और स्टेटमेंट मिलान ट्रैक करें।',
  addAccount: 'खाता जोड़ें',
  recordTransfer: 'ट्रांसफर',
  reconcileAccount: 'मिलान करें',
  billsTitle: 'बिल और आगामी भुगतान',
  billsSubtitle: 'नियमित बिजली, मेंटेनेंस या जीएसटी बिल कभी न चूकें।',
  addBill: 'बिल जोड़ें',
  goalsTitle: 'बचत लक्ष्य',
  goalsSubtitle: 'आपातकालीन निधि, यात्रा फंड और बड़े लक्ष्यों की प्रगति ट्रैक करें।',
  addGoal: 'लक्ष्य जोड़ें',
  reportsTitle: 'वित्तीय रिपोर्ट और निर्यात',
  reportsSubtitle: 'PDF स्टेटमेंट, CSV लेजर और संपूर्ण JSON बैकअप तैयार करें।',
  downloadPdfReport: 'PDF स्टेटमेंट डाउनलोड करें',
  bizOverviewTitle: 'व्यापार वित्तीय स्थिति',
  bizApprovalsTitle: 'खर्च स्वीकृतियाँ और नियंत्रण',
  bizInvoicesTitle: 'इनवॉइस, प्राप्य और संपर्क',
  bizTeamTitle: 'टीम भूमिकाएँ और ऑडिट लॉग',
  commandPalettePlaceholder: 'लेन-देन, त्वरित कार्य या स्क्रीन खोजें...',
  notificationsTitle: 'चेतावनियाँ और सूचनाएँ',
  demoHubLabel: 'डेमो हब',
  tourNext: 'अगला',
  tourBack: 'पीछे',
  tourSkip: 'छोड़ें',
  tourFinish: 'टूर समाप्त करें',
  reconcile: 'मिलान करें',
  whatIfTitle: 'बजट पुनर्वितरण सिम्युलेटर (What-If)',
  calendarHeatmapLegend: 'रंग दैनिक खर्च बनाम सुरक्षित सीमा दर्शाता है',
  csvValidatePreview: 'जाँचें और पूर्वावलोकन',
  csvConfirmImport: 'आयात की पुष्टि करें ({count} पंक्तियाँ)',
  smartQuickAddLabel: 'स्मार्ट क्विक-ऐड (प्राकृतिक भाषा)',
  smartQuickAddPlaceholder: 'उदाहरण: "Swiggy 450 yesterday" या "Uber 320"',
  smartApply: 'लागू करें',
  newGoal: 'नया लक्ष्य',
  addContribution: 'योगदान जोड़ें',
  exportIcs: '.ICS निर्यात',
  subscriptionWasteTitle: 'सब्सक्रिप्शन अपव्यय और वार्षिक प्रभाव',
  recurringDetectedTitle: 'असूचीबद्ध नियमित खर्च पहचाने गए',
  trackAsSubscription: 'सब्सक्रिप्शन में जोड़ें',
  bulkSelected: '{count} चयनित',
  bulkRecategorize: 'श्रेणी बदलें',
  bulkExportSelected: 'चयनित निर्यात',
  bulkDelete: 'चयनित हटाएँ',
};

const gu: TranslationDictionary = {
  navOverview: 'સારાંશ',
  navTransactions: 'વ્યવહારો',
  navAccounts: 'ખાતાઓ',
  navSubscriptions: 'સબ્સ્ક્રિપ્શન',
  navBills: 'બિલ',
  navGoals: 'બચત લક્ષ્યો',
  navBudgets: 'બજેટ',
  navAnalytics: 'વિશ્લેષણ',
  navCalendar: 'કેલેન્ડર',
  navReports: 'રિપોર્ટ્સ',
  navBusinessOverview: 'વ્યાપાર સારાંશ',
  navBusinessApprovals: 'મંજૂરીઓ',
  navBusinessInvoices: 'ઇન્વૉઇસ અને સંપર્કો',
  navBusinessTeam: 'ટીમ અને ઓડિટ',
  navSettings: 'સેટિંગ્સ',
  navMore: 'વધુ',
  transfer: 'ટ્રાન્સફર',
  catTransfer: 'ટ્રાન્સફર',
  addTransaction: 'વ્યવહાર ઉમેરો',
  addSubscription: 'સબ્સ્ક્રિપ્શન ઉમેરો',
  shortcutHint: 'N દબાવો',
  save: 'સાચવો',
  cancel: 'રદ કરો',
  delete: 'કાઢી નાખો',
  edit: 'સંપાદિત કરો',
  confirm: 'પુષ્ટિ કરો',
  close: 'બંધ કરો',
  undo: 'પાછું લાવો',
  reset: 'રીસેટ',
  search: 'શોધો',
  exportCsv: 'CSV નિકાસ',
  importCsv: 'CSV આયાત',
  all: 'બધા',
  expense: 'ખર્ચ',
  income: 'આવક',
  recurring: 'નિયમિત',
  oneTime: 'એક વખત',
  active: 'સક્રિય',
  paused: 'થોભાવેલ',
  monthly: 'માસિક',
  yearly: 'વાર્ષિક',
  todayLabel: 'આજ',
  simulatedDateBadge: 'સિમ્યુલેટેડ તારીખ',
  noBudgetSet: 'કોઈ બજેટ સેટ નથી',
  setBudgetNow: 'બજેટ સેટ કરો',

  catFood: 'ખોરાક',
  catTravel: 'મુસાફરી',
  catRent: 'ભાડું',
  catShopping: 'ખરીદી',
  catBills: 'બિલ',
  catOther: 'અન્ય',
  catIncome: 'આવક',

  overviewTitle: 'નાણાકીય સ્થિતિ',
  overviewSubtitle: 'દૈનિક સુરક્ષિત ખર્ચ મર્યાદા, આગામી રિન્યૂઅલ અને મહિનાના અંતનો અંદાજ.',
  safeToSpendTitle: 'આજે ખર્ચવા માટે સુરક્ષિત',
  perDayRemaining: 'પ્રતિ દિવસ',
  cautiousDailyLabel: 'સાવચેતી દૈનિક મર્યાદા',
  cautiousHelper: 'આ મહિને બાકી {amount} રિન્યૂઅલ અલગ રાખ્યા પછી',
  daysLeftLabel: 'મહિનામાં {days} દિવસ બાકી',
  remainingBudgetLabel: 'બાકી બજેટ',
  spentThisMonthLabel: 'આ મહિને ખર્ચ',
  availableBudgetLabel: 'ઉપલબ્ધ બજેટ',
  forecastTitle: 'મહિનાના અંતનો અંદાજ',
  earlyOverspendWarning: 'વધુ ખર્ચની પૂર્વ ચેતવણી',
  onTrackLabel: 'નિયંત્રણમાં',
  actualLabel: 'વાસ્તવિક',
  projectedLabel: 'અંદાજિત',
  budgetLabel: 'બજેટ',
  overByLabel: 'બજેટથી {amount} વધુ સંભવિત',
  underByLabel: 'બજેટમાં {amount} બચત સંભવિત',
  nonRecurringPaceLabel: 'બિન-નિયમિત ગતિ',
  recurringRecordedLabel: 'નોંધાયેલ નિયમિત ખર્ચ',
  unpaidRenewalsLabel: 'બાકી રિન્યૂઅલ',
  budgetAlertsTitle: 'બજેટ ચેતવણીઓ',
  allBudgetsHealthy: 'તમામ બજેટ હાલમાં 80% મર્યાદાથી નીચે છે.',
  monthlyBurnTitle: 'માસિક સબ્સ્ક્રિપ્શન ખર્ચ',
  annualCommitmentLabel: '{amount} / વર્ષ પ્રતિબદ્ધ',
  activeCountLabel: '{count} સક્રિય',
  upcomingRenewalsTitle: 'આગામી રિન્યૂઅલ',
  noUpcomingRenewals: 'આગામી 7 દિવસમાં કોઈ રિન્યૂઅલ બાકી નથી.',
  insightTitle: 'ખર્ચ સમજ',
  recentTransactionsTitle: 'તાજેતરના વ્યવહારો',
  viewAll: 'બધા જુઓ',
  noTransactionsYet: 'હજુ સુધી કોઈ વ્યવહાર નોંધાયો નથી.',
  logFirstTransaction: 'પ્રથમ વ્યવહાર ઉમેરો',

  statusWarning: 'ચેતવણી (80%+)',
  statusExceeded: 'મર્યાદા પાર',
  statusOnTrack: 'નિયંત્રણમાં',
  statusNoBudget: 'સેટ નથી',

  overdueByDays: '{days} દિવસ વિલંબિત',
  dueToday: 'આજે ચૂકવવાપાત્ર',
  dueInDays: '{days} દિવસમાં',
  renewsOn: 'રિન્યૂ {date}',
  markPaid: 'ચૂકવેલ નોંધો',
  pause: 'થોભાવો',
  resume: 'ફરી શરૂ કરો',
  monthlySavingToast: '{name} થોભાવ્યું — દર મહિને {amount} બચશે',
  subscriptionMarkedPaidToast: '{name} ચૂકવેલ નોંધાયું અને નિયમિત ખર્ચ ઉમેરાયો.',
  subscriptionResumedToast: '{name} ફરી સક્રિય થયું.',
  notEligibleYet: 'રિન્યૂઅલના 7 દિવસની અંદર ઉપલબ્ધ',

  transactionsTitle: 'વ્યવહારો',
  transactionsSubtitle: 'તમામ આવક અને ખર્ચ ઉમેરો, શોધો, ફિલ્ટર કરો અને ચકાસો.',
  searchPlaceholder: 'નોંધ અથવા શ્રેણી શોધો...',
  filterType: 'પ્રકાર',
  filterCategory: 'શ્રેણી',
  dateFrom: 'શરૂઆત તારીખ',
  dateTo: 'અંતિમ તારીખ',
  sortBy: 'ક્રમમાં ગોઠવો',
  sortDateDesc: 'નવા પહેલા',
  sortDateAsc: 'જૂના પહેલા',
  sortAmountDesc: 'સૌથી વધુ રકમ',
  sortAmountAsc: 'સૌથી ઓછી રકમ',
  clearFilters: 'ફિલ્ટર દૂર કરો',
  filteredIncome: 'આવક',
  filteredExpenses: 'ખર્ચ',
  filteredNet: 'ચોખ્ખું',
  showingCount: '{count} વ્યવહારો',
  noMatchingTransactions: 'તમારા ફિલ્ટર મુજબ કોઈ વ્યવહાર મળ્યો નથી.',
  linkedToSub: 'સબ્સ્ક્રિપ્શન રિન્યૂઅલ',
  transactionDeletedToast: 'વ્યવહાર કાઢી નાખ્યો.',
  transactionRestoredToast: 'વ્યવહાર પાછો લાવવામાં આવ્યો.',
  transactionSavedToast: 'વ્યવહાર સાચવાયો.',

  newTransactionTitle: 'નવો વ્યવહાર ઉમેરો',
  editTransactionTitle: 'વ્યવહાર સંપાદિત કરો',
  fieldDate: 'તારીખ',
  fieldType: 'પ્રકાર',
  fieldCategory: 'શ્રેણી',
  fieldAmount: 'રકમ (INR)',
  fieldNote: 'નોંધ',
  fieldNotePlaceholder: 'દા.ત., કરિયાણું, મેટ્રો પાસ',
  fieldRecurring: 'નિયમિત ખર્ચ / આવક',
  fieldRecurringHelp: 'નિયમિત ખર્ચ મહિનાના અંદાજમાં સીધા ઉમેરાય છે અને દૈનિક ગતિથી ગુણાતા નથી.',
  errValidDate: 'કૃપા કરીને માન્ય કેલેન્ડર તારીખ (YYYY-MM-DD) દાખલ કરો.',
  errPositiveAmount: '₹0 થી વધુ માન્ય રકમ દાખલ કરો.',
  errCategoryMismatch: 'શ્રેણી પસંદ કરેલા વ્યવહાર પ્રકાર સાથે મેળ ખાતી હોવી જોઈએ.',

  subscriptionsTitle: 'સબ્સ્ક્રિપ્શન',
  subscriptionsSubtitle: 'નિયમિત યોજનાઓ પર નજર રાખો અને ચાર્જ કપાય તે પહેલાં ચેતવણી મેળવો.',
  monthlyEquivalent: '{amount}/મહિનો સમકક્ષ',
  upcomingSevenDays: '7 દિવસમાં બાકી અને વિલંબિત',
  pausedSubscriptions: 'થોભાવેલ સબ્સ્ક્રિપ્શન',
  noSubscriptionsTitle: 'હજુ કોઈ સબ્સ્ક્રિપ્શન નથી',
  noSubscriptionsBody: 'માસિક અથવા વાર્ષિક પ્લાન ઉમેરીને ખર્ચ અને રિન્યૂઅલ તારીખો ટ્રેક કરો.',
  addFirstSubscription: 'પ્રથમ સબ્સ્ક્રિપ્શન ઉમેરો',
  newSubscriptionTitle: 'સબ્સ્ક્રિપ્શન ઉમેરો',
  editSubscriptionTitle: 'સબ્સ્ક્રિપ્શન સંપાદિત કરો',
  fieldSubName: 'સેવાનું નામ',
  fieldSubNamePlaceholder: 'દા.ત., Netflix Premium, iCloud+',
  fieldCycle: 'બિલિંગ ચક્ર',
  fieldNextRenewal: 'આગામી રિન્યૂઅલ તારીખ',
  fieldStatus: 'સ્થિતિ',
  errSubNameRequired: 'કૃપા કરીને સબ્સ્ક્રિપ્શનનું નામ દાખલ કરો.',
  deleteSubConfirmTitle: 'સબ્સ્ક્રિપ્શન કાઢી નાખવું?',
  deleteSubConfirmBody: 'શું "{name}" સૂચિમાંથી દૂર કરવું? જૂના નોંધાયેલા વ્યવહારો રહેશે.',
  subscriptionSavedToast: 'સબ્સ્ક્રિપ્શન સાચવાયું.',
  subscriptionDeletedToast: 'સબ્સ્ક્રિપ્શન કાઢી નાખ્યું.',

  budgetsTitle: 'બજેટ અને કેરી-ઓવર',
  budgetsSubtitle: 'બચેલું બજેટ આવતા મહિને ઉમેરાય છે; વધુ ખર્ચ આવતા મહિનામાંથી ઘટે છે.',
  overallMonthlyBudget: 'કુલ માસિક બજેટ',
  categoryBudgetsTitle: 'શ્રેણી મુજબ બજેટ',
  openingCarryOver: 'શરૂઆતનું કેરી-ઓવર',
  closingCarryOver: 'અંદાજિત અંતિમ',
  monthlyBase: 'માસિક આધાર',
  availableTotal: 'આ મહિને ઉપલબ્ધ',
  carryOverHistoryTitle: 'કુલ કેરી-ઓવર ખાતાવહી',
  carryOverExplainer: 'પ્રથમ ડેટા મહિનાથી લાઇવ ગણતરી. કોઈપણ જૂનો વ્યવહાર બદલવાથી આગળના બધા મહિના ફરી ગણાય છે.',
  monthCol: 'મહિનો',
  openingCol: 'શરૂઆત',
  budgetCol: 'માસિક',
  spentCol: 'ખર્ચ',
  closingCol: 'અંતિમ',
  editBudgetAmount: 'બજેટ સંપાદિત કરો',
  saveBudgets: 'બજેટ સાચવો',
  budgetsSavedToast: 'બજેટ અપડેટ થયું.',
  clearBudgetHint: 'મર્યાદા દૂર કરવા ખાલી છોડી દો.',

  analyticsTitle: 'વિશ્લેષણ',
  analyticsSubtitle: 'શ્રેણી ખર્ચ, માસિક આવક વિરુદ્ધ ખર્ચ અને બદલાવ સમજો.',
  totalIncome: 'કુલ આવક',
  totalExpenses: 'કુલ ખર્ચ',
  netSavings: 'ચોખ્ખો પ્રવાહ',
  savingsRate: 'બચત દર',
  categoryBreakdownTitle: 'શ્રેણી મુજબ ખર્ચ',
  incomeVsExpenseTitle: 'માસિક આવક વિરુદ્ધ ખર્ચ',
  topCategoriesTitle: 'મુખ્ય ખર્ચ શ્રેણીઓ',
  vsLastMonth: 'ગયા મહિનાની તુલનામાં',
  noPrevMonthData: 'ગયા મહિને ખર્ચ નથી',
  insightCategoryIncrease: 'તમે આ મહિને {category} પર {percent}% વધુ ખર્ચ કર્યો ({current} વિરુદ્ધ ગયા મહિને {previous}).',
  insightCategoryDecrease: 'તમે આ મહિને {category} નો ખર્ચ {percent}% ઘટાડ્યો ({current} વિરુદ્ધ ગયા મહિને {previous}).',
  insightNewCategory: 'આ મહિને {category} તમારો મુખ્ય ખર્ચ ({current}) છે; ગયા મહિને તેમાં કોઈ ખર્ચ નહોતો.',
  insightTopCategory: 'આ મહિને તમારા કુલ ખર્ચનો {percent}% હિસ્સો {category} ({current}) માં છે.',
  insightNoData: 'ખર્ચ વિશ્લેષણ જોવા માટે આ મહિનાના ખર્ચ ઉમેરો.',

  calendarTitle: 'ચુકવણી કેલેન્ડર',
  calendarSubtitle: 'આગામી સબ્સ્ક્રિપ્શન રિન્યૂઅલ અને દૈનિક વ્યવહારોનું સમયપત્રક.',
  calendarRenewalsLegend: 'સબ્સ્ક્રિપ્શન રિન્યૂઅલ',
  calendarExpensesLegend: 'નોંધાયેલ ખર્ચ',
  calendarIncomeLegend: 'નોંધાયેલ આવક',
  selectedDayDetails: '{date} ની પ્રવૃત્તિ',
  noEventsOnDay: 'આ દિવસે કોઈ વ્યવહાર અથવા રિન્યૂઅલ નથી.',
  scheduledRenewal: 'નિર્ધારિત રિન્યૂઅલ',

  csvImportTitle: 'વ્યવહારો CSV આયાત કરો',
  csvImportSubtitle: 'બિન-નિયમિત વ્યવહારો આયાત કરવા CSV ફાઇલ પસંદ કરો અથવા પેસ્ટ કરો.',
  csvColumnsRequired: 'જરૂરી કૉલમ ક્રમ: date,type,category,amount,note',
  csvChooseFile: 'CSV ફાઇલ પસંદ કરો',
  csvPasteLabel: 'અથવા CSV સામગ્રી પેસ્ટ કરો',
  csvPastePlaceholder: 'date,type,category,amount,note\n2026-06-10,expense,Food,350,"Coffee, sandwich"',
  csvPreviewAndImport: 'ચકાસો અને આયાત કરો',
  csvImportedCount: 'આયાત થયા',
  csvSkippedCount: 'ડુપ્લિકેટ છોડ્યા',
  csvRejectedCount: 'નકારાયેલ પંક્તિઓ',
  csvRejectionReasons: 'નકારવાના કારણો',
  csvRowLabel: 'પંક્તિ {row}',
  csvExportSuccess: 'CSV ડાઉનલોડ થઈ.',

  settingsTitle: 'સેટિંગ્સ',
  settingsSubtitle: 'થીમ, ફોન્ટ કદ, ભાષા, સિમ્યુલેટેડ તારીખ અને બેકઅપ ગોઠવો.',
  appearanceSection: 'દેખાવ અને સુલભતા',
  themeLabel: 'થીમ',
  themeDark: 'ડાર્ક',
  themeLight: 'લાઇટ',
  themeSystem: 'સિસ્ટમ',
  fontSizeLabel: 'ટેક્સ્ટ કદ',
  fontSmall: 'નાનું',
  fontDefault: 'સામાન્ય',
  fontLarge: 'મોટું',
  fontExtraLarge: 'ખૂબ મોટું',
  decreaseFont: 'ટેક્સ્ટ નાનું કરો',
  increaseFont: 'ટેક્સ્ટ મોટું કરો',
  languageSection: 'ભાષા',
  languageLabel: 'ઇન્ટરફેસ ભાષા',
  languageHelp: 'PACE બ્રાન્ડ નામ અને તમારી વ્યક્તિગત નોંધો બદલ્યા વિના સમગ્ર ઇન્ટરફેસ ભાષાંતરિત થાય છે.',
  dateCurrencySection: 'તારીખ અને ચલણ',
  simulatedTodayLabel: 'સિમ્યુલેટેડ "આજ" ની તારીખ',
  simulatedTodayHelp: 'દૈનિક મર્યાદા, રિન્યૂઅલ, કેરી-ઓવર અને અંદાજ આ તારીખથી ચાલે છે. ડિફોલ્ટ લાઇવ IST તારીખ છે.',
  useLiveIstToday: 'લાઇવ IST તારીખ વાપરો',
  currencyLabel: 'ચલણ ફોર્મેટ',
  currencyValue: 'INR (₹) · ભારતીય અંક પદ્ધતિ · પૂર્ણાંક પૈસા',
  dataManagementSection: 'ડેટા અને બેકઅપ',
  loadDemoData: 'ડેમો ડેટા લોડ કરો',
  loadDemoHelp: 'આજ મુજબ ઘણા મહિનાનો વાસ્તવિક ડેટા લોડ કરો. બે વાર લોડ કરવાથી ડુપ્લિકેટ થશે નહીં.',
  exportBackupJson: 'JSON બેકઅપ નિકાસ કરો',
  importBackupJson: 'JSON બેકઅપ પુનઃસ્થાપિત કરો',
  backupHelp: 'તમારો સંપૂર્ણ PACE ડેટા ડાઉનલોડ કરો અથવા પુનઃસ્થાપિત કરો.',
  clearAllData: 'બધો ડેટા કાઢી નાખો',
  clearAllHelp: 'આ બ્રાઉઝરમાંથી બધા વ્યવહારો, સબ્સ્ક્રિપ્શન અને બજેટ કાયમી ધોરણે કાઢી નાખો.',
  clearAllConfirmTitle: 'બધો ડેટા કાઢી નાખવો?',
  clearAllConfirmBody: 'આ સ્થાનિક રીતે સાચવેલા બધા વ્યવહારો, સબ્સ્ક્રિપ્શન અને બજેટ ભૂંસી નાખશે. પહેલા JSON બેકઅપ લો.',
  restoreBackupConfirmTitle: 'બેકઅપ પુનઃસ્થાપિત કરવો?',
  restoreBackupConfirmBody: 'શું વર્તમાન ડેટાને આ બેકઅપના {txCount} વ્યવહારો અને {subCount} સબ્સ્ક્રિપ્શન સાથે બદલવો?',
  resetPreferences: 'પસંદગીઓ ડિફોલ્ટ પર રીસેટ કરો',
  aboutSection: 'PACE વિશે',
  appVersionLabel: 'આવૃત્તિ',
  aboutDescription: 'PACE એ સ્થાનિક-પ્રથમ ખર્ચ અને સબ્સ્ક્રિપ્શન ટ્રેકર છે જે વધુ ખર્ચ અથવા ભૂલાયેલા રિન્યૂઅલ પહેલાં ચેતવણી આપે છે.',
  privacyTitle: '100% સ્થાનિક અને ખાનગી',
  privacyDescription: 'તમારો તમામ નાણાકીય ડેટા ફક્ત તમારા બ્રાઉઝરના localStorage માં રહે છે. કોઈ સર્વર કે લોગિન નથી.',
  demoLoadedToast: 'ડેमो ડેટા લોડ થયો.',
  dataClearedToast: 'બધો સ્થાનિક ડેટા કાઢી નાખ્યો.',
  prefsResetToast: 'પસંદગીઓ ડિફોલ્ટ પર રીસેટ થઈ.',
  backupExportedToast: 'JSON બેકઅપ ડાઉનલોડ થયું.',
  backupRestoredToast: 'બેકઅપ સફળતાપૂર્વક પુનઃસ્થાપિત થયું.',

  storageCorruptTitle: 'સાચવેલ બ્રાઉઝર ડેટા ક્ષતિગ્રસ્ત જણાય છે',
  storageBlockedTitle: 'બ્રાઉઝર સ્ટોરેજ અવરોધિત છે',
  storageQuotaTitle: 'બ્રાઉઝર સ્ટોરેજ ભરાઈ ગયું છે',
  downloadRawBackup: 'કાચો ડેટા ડાઉનલોડ કરો',
  resetStorageStartFresh: 'રીસેટ કરો અને ડેમો લોડ કરો',
  dismissWarning: 'બંધ કરો',

  landingNavFeatures: 'સુવિધાઓ',
  landingNavBusiness: 'વ્યાપાર',
  landingNavHowItWorks: 'કેવી રીતે કામ કરે છે',
  landingStartTour: '60 સેકન્ડ ટૂર',
  landingLaunchApp: 'લાઇવ એપ ખોલો',
  landingHeroHeadline: 'વધુ ખર્ચ અથવા ભૂલાયેલા સબ્સ્ક્રિપ્શન ચાર્જ પહેલાં ચેતવણી મેળવો.',
  landingHeroSubhead: 'લાઇવ દૈનિક ખર્ચ મર્યાદા, ડાયનામિક કેરી-ઓવર બજેટ, 7-દિવસ રિન્યૂઅલ રડાર અને વ્યાપાર મંજૂરીઓ — 100% તમારા બ્રાઉઝરમાં ખાનગી.',
  landingHeroPrimaryCta: 'લાઇવ વર્કસ્પેસ ખોલો (ડેમો ડેટા સાથે)',
  landingHeroSecondaryCta: '60-સેકન્ડ ઇન્ટરેક્ટિવ ગાઇડેડ ટૂર શરૂ કરો',
  landingScenarioLabel: 'ત્વરિત સેન્ડબોક્સ દૃશ્યો:',
  scenarioHealthy: 'સંતુલિત મહિનો',
  scenarioOverspend: 'વધુ ખર્ચ સંકટ',
  scenarioRenewalStorm: 'રિન્યૂઅલ તોફાન',
  scenarioEmpty: 'ખાલી સ્થિતિ',
  scenarioBusinessApprovals: 'વ્યાપાર મંજૂરીઓ',
  personalWorkspace: 'વ્યક્તિગત',
  businessWorkspace: 'વ્યાપાર',
  privacyBlurOn: 'ગોપનીયતા બ્લર ચાલુ',
  privacyBlurOff: 'ગોપનીયતા બ્લર બંધ',
  startGuidedTour: 'ટૂર',
  affordabilityTitle: 'શું હું આ ખર્ચ ઉઠાવી શકું?',
  affordabilityCta: 'શું હું આ લઈ શકું?',
  healthScoreTitle: 'નાણાકીય આરોગ્ય સ્કોર',
  timeTravelTitle: 'તારીખ ટાઇમ-ટ્રાવેલ',
  timeTravelReset: 'લાઇવ IST પર રીસેટ કરો',
  accountsTitle: 'ખાતાઓ અને નેટ વર્થ',
  accountsSubtitle: 'બેંક બેલેન્સ, રોકડ વૉલેટ, ક્રેડિટ કાર્ડ, આંતરિક ટ્રાન્સફર અને સ્ટેટમેન્ટ મેળાપ ટ્રેક કરો.',
  addAccount: 'ખાતું ઉમેરો',
  recordTransfer: 'ટ્રાન્સફર',
  reconcileAccount: 'મેળાપ કરો',
  billsTitle: 'બિલ અને નિર્ધારિત ચુકવણીઓ',
  billsSubtitle: 'નિયમિત ઉપયોગિતા બિલ, સોસાયટી ફી અથવા GST ચુકવણી ક્યારેય ચૂકશો નહીં.',
  addBill: 'બિલ ઉમેરો',
  goalsTitle: 'બચત લક્ષ્યો',
  goalsSubtitle: 'ઇમરજન્સી ફંડ, પ્રવાસ ભંડોળ અને મોટા લક્ષ્યોની પ્રગતિ ટ્રેક કરો.',
  addGoal: 'લક્ષ્ય ઉમેરો',
  reportsTitle: 'નાણાકીય રિપોર્ટ્સ અને નિકાસ',
  reportsSubtitle: 'PDF સ્ટેટમેન્ટ, CSV લેજર અને સંપૂર્ણ JSON બેકઅપ ડાઉનલોડ કરો.',
  downloadPdfReport: 'PDF સ્ટેટમેન્ટ ડાઉનલોડ કરો',
  bizOverviewTitle: 'વ્યાપાર નાણાકીય સ્થિતિ',
  bizApprovalsTitle: 'ખર્ચ મંજૂરીઓ અને નિયંત્રણ',
  bizInvoicesTitle: 'ઇન્વૉઇસ, પ્રાપ્ય અને સંપર્કો',
  bizTeamTitle: 'ટીમ ભૂમિકાઓ અને ઓડિટ લોગ',
  commandPalettePlaceholder: 'વ્યવહારો, ક્રિયાઓ અથવા સ્ક્રીન શોધો...',
  notificationsTitle: 'ચેતવણીઓ અને સૂચનાઓ',
  demoHubLabel: 'ડેમો હબ',
  tourNext: 'આગળ',
  tourBack: 'પાછળ',
  tourSkip: 'છોડો',
  tourFinish: 'ટૂર પૂર્ણ કરો',
  reconcile: 'મેળવણી કરો',
  whatIfTitle: 'બજેટ પુનઃવિતરણ સિમ્યુલેટર (What-If)',
  calendarHeatmapLegend: 'શેડિંગ દૈનિક ખર્ચ વિરુદ્ધ સુરક્ષિત મર્યાદા દર્શાવે છે',
  csvValidatePreview: 'ચકાસો અને પૂર્વાવલોકન',
  csvConfirmImport: 'આયાતની પુષ્ટિ કરો ({count} પંક્તિઓ)',
  smartQuickAddLabel: 'સ્માર્ટ ક્વિક-એડ (નેચરલ લેંગ્વેજ)',
  smartQuickAddPlaceholder: 'ઉદાહરણ: "Swiggy 450 yesterday" અથવા "Uber 320"',
  smartApply: 'લાગુ કરો',
  newGoal: 'નવું લક્ષ્ય',
  addContribution: 'ફાળો ઉમેરો',
  exportIcs: '.ICS નિકાસ',
  subscriptionWasteTitle: 'સબ્સ્ક્રિપ્શન વ્યય અને વાર્ષિક અસર',
  recurringDetectedTitle: 'બિન-સૂચિબદ્ધ નિયમિત ખર્ચ મળ્યા',
  trackAsSubscription: 'સબ્સ્ક્રિપ્શન તરીકે ટ્રેક કરો',
  bulkSelected: '{count} પસંદ કરેલ',
  bulkRecategorize: 'શ્રેણી બદલો',
  bulkExportSelected: 'પસંદ કરેલ નિકાસ',
  bulkDelete: 'પસંદ કરેલ કાઢી નાખો',
};

// Fix minor Devanagari typo in Gujarati demoLoadedToast
gu.demoLoadedToast = 'ડેમો ડેટા લોડ થયો.';

export const TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  en,
  hi,
  gu,
};

export function translate(
  lang: LanguageCode,
  key: keyof TranslationDictionary,
  vars?: Record<string, string | number>
): string {
  const dict = TRANSLATIONS[lang] ?? TRANSLATIONS.en;
  let template = dict[key] ?? TRANSLATIONS.en[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      template = template.replaceAll(`{${k}}`, String(v));
    }
  }
  return template;
}

export function translateCategory(lang: LanguageCode, category: TransactionCategory | ExpenseCategory): string {
  const map: Record<TransactionCategory, keyof TranslationDictionary> = {
    Food: 'catFood',
    Travel: 'catTravel',
    Rent: 'catRent',
    Shopping: 'catShopping',
    Bills: 'catBills',
    Other: 'catOther',
    Income: 'catIncome',
    Transfer: 'catTransfer',
  };
  return translate(lang, map[category]);
}
