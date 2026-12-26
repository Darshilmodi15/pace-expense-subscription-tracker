import React from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Landmark,
  Lightbulb,
  PiggyBank,
  Receipt,
  Repeat,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatINR } from '../domain/money';
import { formatDisplayDate } from '../domain/dates';
import { evaluateBill } from '../domain/bills';
import { translateCategory } from '../i18n/translations';
import { formatFinancialInsight } from '../utils/formatInsight';

export const OverviewScreen: React.FC = () => {
  const {
    state,
    today,
    scopedTransactions,
    safeToSpend,
    forecast,
    budgetsSummary,
    analytics,
    monthlyBurnPaise,
    yearlyCommitmentPaise,
    upcomingRenewals,
    accountsOverview,
    goalsSummary,
    setActiveScreen,
    openQuickAdd,
    paySubscriptionNow,
    t,
  } = useApp();

  const lang = state.preferences.language;
  const activeSubCount = state.subscriptions.filter((s) => s.status === 'active').length;

  const recentTransactions = [...scopedTransactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  const upcomingBills = state.bills
    .filter((b) => b.workspace === 'personal' && b.status === 'unpaid')
    .map((b) => ({ bill: b, urgency: evaluateBill(b, today) }))
    .filter((x) => x.urgency.urgency === 'overdue' || x.urgency.urgency === 'due-soon');
  const upcomingBillsTotalPaise = upcomingBills.reduce((sum, x) => sum + x.bill.amountPaise, 0);

  const insightText = formatFinancialInsight(analytics.insight, lang);

  // Progress bar for forecast vs budget
  const forecastRatio =
    forecast.availableBudgetPaise && forecast.availableBudgetPaise > 0
      ? Math.min(130, Math.round((forecast.projectedTotalPaise / forecast.availableBudgetPaise) * 100))
      : 0;
  const actualRatio =
    forecast.availableBudgetPaise && forecast.availableBudgetPaise > 0
      ? Math.min(100, Math.round((forecast.actualSpentPaise / forecast.availableBudgetPaise) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#10141B] dark:text-[#F3F5F8]">
          {t('overviewTitle')}
        </h1>
        <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
          {t('overviewSubtitle')}
        </p>
      </div>

      {/* Focal Anchor Row: Safe-to-Spend Hero + Month-End Forecast */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Dominant Focal Card: Safe-to-Spend */}
        <section
          aria-labelledby="safe-to-spend-heading"
          className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2
                id="safe-to-spend-heading"
                className="text-sm font-semibold text-[#4B5563] dark:text-[#9AA3B2]"
              >
                {t('safeToSpendTitle')}
              </h2>
              <span className="text-xs font-mono text-[#6B7280] dark:text-[#848E9F] tabular-nums">
                {t('daysLeftLabel', { days: safeToSpend.daysLeftIncludingToday })}
              </span>
            </div>

            {safeToSpend.hasBudget && safeToSpend.dailyPaise !== null ? (
              <>
                <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span
                    data-testid="safe-to-spend-daily"
                    className="font-mono text-4xl sm:text-5xl font-bold tracking-tight tabular-nums text-[#0A875D] dark:text-[#2EE6A6]"
                  >
                    {formatINR(safeToSpend.dailyPaise, { lang })}
                  </span>
                  <span className="text-sm text-[#6B7280] dark:text-[#848E9F]">
                    {t('perDayRemaining')}
                  </span>
                </div>

                {/* Cautious Safe-to-Spend figure */}
                <div className="mt-5 pt-4 border-t border-[#E4E7EC] dark:border-[#252A34] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2]">
                      {t('cautiousDailyLabel')}
                    </div>
                    <p className="text-xs text-[#6B7280] dark:text-[#7D8696] mt-0.5">
                      {t('cautiousHelper', {
                        amount: formatINR(safeToSpend.unpaidRenewalsDuePaise, { lang }),
                      })}
                    </p>
                  </div>
                  <div
                    data-testid="safe-to-spend-cautious"
                    className="font-mono text-xl font-semibold tabular-nums text-[#10141B] dark:text-[#F3F5F8] whitespace-nowrap"
                  >
                    {formatINR(safeToSpend.cautiousDailyPaise ?? 0, { lang })}
                    <span className="text-xs font-sans font-normal text-[#6B7280] dark:text-[#848E9F] ml-1.5">
                      {t('perDayRemaining')}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="mt-5 py-4">
                <p className="text-base font-medium text-[#10141B] dark:text-[#F3F5F8]">
                  {t('noBudgetSet')}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveScreen('budgets')}
                  className="mt-3 min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>{t('setBudgetNow')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* 3-Column Bottom Strip separated by hairline divider (no nested cards) */}
          <div className="mt-6 pt-4 border-t border-[#E4E7EC] dark:border-[#252A34] grid grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                {t('availableBudgetLabel')}
              </div>
              <div className="mt-1 font-mono text-sm sm:text-base font-semibold tabular-nums">
                {safeToSpend.availableBudgetPaise !== null
                  ? formatINR(safeToSpend.availableBudgetPaise, { lang })
                  : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                {t('spentThisMonthLabel')}
              </div>
              <div className="mt-1 font-mono text-sm sm:text-base font-semibold tabular-nums">
                {formatINR(safeToSpend.spentThisMonthPaise, { lang })}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                {t('remainingBudgetLabel')}
              </div>
              <div
                className={`mt-1 font-mono text-sm sm:text-base font-semibold tabular-nums ${
                  safeToSpend.remainingPaise !== null && safeToSpend.remainingPaise < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : ''
                }`}
              >
                {safeToSpend.remainingPaise !== null
                  ? formatINR(safeToSpend.remainingPaise, { lang })
                  : '—'}
              </div>
            </div>
          </div>
        </section>

        {/* Month-End Forecast Panel */}
        <section
          aria-labelledby="forecast-heading"
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2
                id="forecast-heading"
                className="text-sm font-semibold text-[#4B5563] dark:text-[#9AA3B2]"
              >
                {t('forecastTitle')}
              </h2>
              {forecast.availableBudgetPaise !== null && (
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    forecast.isEarlyOverspendWarning
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-[#0A875D] dark:text-[#2EE6A6]'
                  }`}
                >
                  {forecast.isEarlyOverspendWarning ? (
                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {forecast.isEarlyOverspendWarning
                      ? t('earlyOverspendWarning')
                      : t('onTrackLabel')}
                  </span>
                </span>
              )}
            </div>

            <div className="mt-4">
              <div
                data-testid="forecast-projected"
                className="font-mono text-3xl font-bold tabular-nums text-[#10141B] dark:text-[#F3F5F8]"
              >
                {formatINR(forecast.projectedTotalPaise, { lang })}
              </div>
              {forecast.deltaAgainstBudgetPaise !== null ? (
                <p
                  className={`mt-1 text-xs font-medium ${
                    forecast.deltaAgainstBudgetPaise < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-[#0A875D] dark:text-[#2EE6A6]'
                  }`}
                >
                  {forecast.deltaAgainstBudgetPaise < 0
                    ? t('overByLabel', {
                        amount: formatINR(Math.abs(forecast.deltaAgainstBudgetPaise), { lang }),
                      })
                    : t('underByLabel', {
                        amount: formatINR(forecast.deltaAgainstBudgetPaise, { lang }),
                      })}
                </p>
              ) : (
                <p className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F]">
                  {t('noBudgetSet')}
                </p>
              )}
            </div>

            {/* Dual bar: Actual vs Projected against Budget */}
            {forecast.availableBudgetPaise !== null && forecast.availableBudgetPaise > 0 && (
              <div className="mt-4">
                <div className="h-2.5 w-full rounded-full bg-[#EEF1F5] dark:bg-[#232833] overflow-hidden relative">
                  <div
                    className={`h-full rounded-full transition-all ${
                      forecast.isEarlyOverspendWarning
                        ? 'bg-rose-500/40 dark:bg-rose-400/35'
                        : 'bg-[#0A875D]/35 dark:bg-[#2EE6A6]/35'
                    }`}
                    style={{ width: `${Math.min(100, forecastRatio)}%` }}
                  />
                  <div
                    className={`h-full rounded-full absolute top-0 left-0 ${
                      forecast.isEarlyOverspendWarning
                        ? 'bg-rose-600 dark:bg-rose-400'
                        : 'bg-[#0A875D] dark:bg-[#2EE6A6]'
                    }`}
                    style={{ width: `${actualRatio}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs font-mono text-[#6B7280] dark:text-[#848E9F] tabular-nums">
                  <span>
                    {t('actualLabel')}: {formatINR(forecast.actualSpentPaise, { lang })}
                  </span>
                  <span>
                    {t('budgetLabel')}: {formatINR(forecast.availableBudgetPaise, { lang })}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* A + B + C breakdown */}
          <dl className="mt-5 pt-4 border-t border-[#E4E7EC] dark:border-[#252A34] space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#6B7280] dark:text-[#848E9F]">
                {t('nonRecurringPaceLabel')}
              </dt>
              <dd className="font-mono font-medium tabular-nums">
                {formatINR(forecast.projectedNonRecurringPaise, { lang })}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#6B7280] dark:text-[#848E9F]">
                {t('recurringRecordedLabel')}
              </dt>
              <dd className="font-mono font-medium tabular-nums">
                {formatINR(forecast.recurringInMonthPaise, { lang })}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#6B7280] dark:text-[#848E9F]">
                {t('unpaidRenewalsLabel')}
              </dt>
              <dd className="font-mono font-medium tabular-nums">
                {formatINR(forecast.unpaidRenewalsDuePaise, { lang })}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Second Row: Monthly Burn + Insight + Budget Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Monthly Burn */}
        <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#4B5563] dark:text-[#9AA3B2]">
                {t('monthlyBurnTitle')}
              </h2>
              <Repeat className="w-4 h-4 text-[#6B7280] dark:text-[#848E9F]" aria-hidden="true" />
            </div>
            <div
              data-testid="overview-monthly-burn"
              className="mt-3 font-mono text-2xl font-bold tabular-nums"
            >
              {formatINR(monthlyBurnPaise, { lang })}
            </div>
            <div className="mt-1.5 text-xs text-[#6B7280] dark:text-[#848E9F] flex items-center gap-2">
              <span>{t('activeCountLabel', { count: activeSubCount })}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {t('annualCommitmentLabel', {
                  amount: formatINR(yearlyCommitmentPaise, { lang }),
                })}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('subscriptions')}
            className="mt-4 pt-3 border-t border-[#E4E7EC] dark:border-[#252A34] text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6] hover:underline flex items-center justify-between cursor-pointer"
          >
            <span>{t('navSubscriptions')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>

        {/* Budget Alerts */}
        <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#4B5563] dark:text-[#9AA3B2]">
                {t('budgetAlertsTitle')}
              </h2>
              <AlertTriangle
                className={`w-4 h-4 ${
                  budgetsSummary.alerts.length > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-[#6B7280] dark:text-[#848E9F]'
                }`}
                aria-hidden="true"
              />
            </div>

            {budgetsSummary.alerts.length === 0 ? (
              <p className="mt-3 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
                {t('allBudgetsHealthy')}
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {budgetsSummary.alerts.slice(0, 3).map((alert) => {
                  const isExceeded = alert.status === 'exceeded';
                  const name =
                    alert.scope === 'overall'
                      ? t('overallMonthlyBudget')
                      : translateCategory(lang, alert.scope);
                  const pct = Math.round(alert.evaluation.percentUsed ?? 100);
                  return (
                    <li
                      key={alert.scope}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <span className="font-medium truncate block">{name}</span>
                        <span
                          className={`text-xs font-medium ${
                            isExceeded
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {isExceeded ? t('statusExceeded') : t('statusWarning')}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        {pct}% · {formatINR(alert.evaluation.spentPaise, { lang })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('budgets')}
            className="mt-4 pt-3 border-t border-[#E4E7EC] dark:border-[#252A34] text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6] hover:underline flex items-center justify-between cursor-pointer"
          >
            <span>{t('navBudgets')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>

        {/* Data-Driven Insight */}
        <section className="md:col-span-2 lg:col-span-1 rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#4B5563] dark:text-[#9AA3B2]">
                {t('insightTitle')}
              </h2>
              <Lightbulb
                className="w-4 h-4 text-[#0A875D] dark:text-[#2EE6A6]"
                aria-hidden="true"
              />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#10141B] dark:text-[#E5E9F0]">
              {insightText}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('analytics')}
            className="mt-4 pt-3 border-t border-[#E4E7EC] dark:border-[#252A34] text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6] hover:underline flex items-center justify-between cursor-pointer"
          >
            <span>{t('navAnalytics')}</span>
            <TrendingUp className="w-3.5 h-3.5" />
          </button>
        </section>
      </div>

      {/* Wealth & Obligations Strip: Accounts Net Worth, Savings Goals, Upcoming Bills */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E7EC] dark:divide-[#252A34]">
        <div className="pb-4 sm:pb-0 sm:pr-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#6B7280] dark:text-[#848E9F]">
              <span>Tracked Net Worth</span>
              <Landmark className="w-4 h-4 text-[#0A875D] dark:text-[#2EE6A6]" aria-hidden="true" />
            </div>
            <div className="mt-2 font-mono text-xl font-bold tabular-nums">
              {formatINR(accountsOverview.netWorthPaise, { lang })}
            </div>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#848E9F]">
              {accountsOverview.summaries.length} active accounts
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('accounts')}
            className="mt-3 text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6] hover:underline inline-flex items-center gap-1 cursor-pointer self-start"
          >
            <span>Manage accounts</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="py-4 sm:py-0 sm:px-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#6B7280] dark:text-[#848E9F]">
              <span>Savings Goals</span>
              <PiggyBank className="w-4 h-4 text-[#0A875D] dark:text-[#2EE6A6]" aria-hidden="true" />
            </div>
            <div className="mt-2 font-mono text-xl font-bold tabular-nums">
              {formatINR(goalsSummary.totalSavedPaise, { lang })}
            </div>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#848E9F] font-mono tabular-nums">
              {goalsSummary.overallProgressPercent}% of {formatINR(goalsSummary.totalTargetPaise, { lang })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('goals')}
            className="mt-3 text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6] hover:underline inline-flex items-center gap-1 cursor-pointer self-start"
          >
            <span>View goals</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="pt-4 sm:pt-0 sm:pl-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#6B7280] dark:text-[#848E9F]">
              <span>Bills Due Soon</span>
              <Receipt
                className={`w-4 h-4 ${
                  upcomingBills.length > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-[#6B7280] dark:text-[#848E9F]'
                }`}
                aria-hidden="true"
              />
            </div>
            <div className="mt-2 font-mono text-xl font-bold tabular-nums">
              {formatINR(upcomingBillsTotalPaise, { lang })}
            </div>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#848E9F]">
              {upcomingBills.length === 0
                ? 'No overdue or upcoming bills'
                : `${upcomingBills.length} unpaid bill${upcomingBills.length > 1 ? 's' : ''} due soon`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('bills')}
            className="mt-3 text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6] hover:underline inline-flex items-center gap-1 cursor-pointer self-start"
          >
            <span>Open bills</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Third Row: Upcoming Renewals & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Upcoming Renewals (Due within 7 days & Overdue) */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4E7EC] dark:border-[#252A34]">
            <h2 className="text-sm font-semibold text-[#10141B] dark:text-[#F3F5F8]">
              {t('upcomingRenewalsTitle')}
            </h2>
            <button
              type="button"
              onClick={() => setActiveScreen('subscriptions')}
              className="text-xs font-medium text-[#0A875D] dark:text-[#2EE6A6] hover:underline cursor-pointer whitespace-nowrap"
            >
              {t('viewAll')}
            </button>
          </div>

          {upcomingRenewals.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6B7280] dark:text-[#848E9F]">
              {t('noUpcomingRenewals')}
            </p>
          ) : (
            <ul className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]">
              {upcomingRenewals.map(({ subscription, info }) => {
                const isOverdue = info.urgency === 'overdue';
                const statusLabel = isOverdue
                  ? t('overdueByDays', { days: Math.abs(info.daysUntil ?? 1) })
                  : info.daysUntil === 0
                    ? t('dueToday')
                    : t('dueInDays', { days: info.daysUntil ?? 1 });

                return (
                  <li
                    key={subscription.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        {subscription.name}
                      </div>
                      <div className="mt-0.5 text-xs flex flex-wrap items-center gap-1.5 text-[#6B7280] dark:text-[#848E9F]">
                        <span
                          className={`font-medium ${
                            isOverdue
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {statusLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDisplayDate(subscription.nextRenewalDate, lang, 'short')}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-sm font-semibold tabular-nums">
                        {formatINR(subscription.amountPaise, { lang })}
                      </span>
                      {info.isEligibleToMarkPaid && (
                        <button
                          type="button"
                          onClick={() => paySubscriptionNow(subscription.id)}
                          aria-label={`${t('markPaid')} ${subscription.name}`}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {t('markPaid')}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Recent Transactions */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4E7EC] dark:border-[#252A34]">
            <h2 className="text-sm font-semibold text-[#10141B] dark:text-[#F3F5F8]">
              {t('recentTransactionsTitle')}
            </h2>
            <button
              type="button"
              onClick={() => setActiveScreen('transactions')}
              className="text-xs font-medium text-[#0A875D] dark:text-[#2EE6A6] hover:underline cursor-pointer whitespace-nowrap"
            >
              {t('viewAll')}
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#6B7280] dark:text-[#848E9F]">
                {t('noTransactionsYet')}
              </p>
              <button
                type="button"
                onClick={() => openQuickAdd(null)}
                className="mt-3 min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-sm font-semibold cursor-pointer"
              >
                {t('logFirstTransaction')}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]">
              {recentTransactions.map((tx) => (
                <li
                  key={tx.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate inline-flex items-center gap-1.5">
                      {tx.type === 'transfer' && (
                        <ArrowLeftRight className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">{tx.note || translateCategory(lang, tx.category)}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#6B7280] dark:text-[#848E9F] flex flex-wrap items-center gap-1.5">
                      <span>{translateCategory(lang, tx.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDisplayDate(tx.date, lang, 'short')}
                      </span>
                      {tx.recurring && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{t('recurring')}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div
                    className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                      tx.type === 'income'
                        ? 'text-[#0A875D] dark:text-[#2EE6A6]'
                        : tx.type === 'transfer'
                          ? 'text-sky-600 dark:text-sky-400'
                          : 'text-[#10141B] dark:text-[#F3F5F8]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄ ' : '-'}
                    {formatINR(tx.amountPaise, { lang })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
