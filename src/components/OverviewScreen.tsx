import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Plus,
  Receipt,
  Repeat,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatINR } from '../domain/money';
import { formatMonthLabel, formatShortDate, getMonthKey, parseDateParts } from '../domain/dates';
import { translateCategory } from '../i18n/translations';
import { analyzeSubscriptionWaste, detectPotentialSubscriptions } from '../domain/smartParser';

export const OverviewScreen: React.FC = () => {
  const {
    state,
    today,
    scopedTransactions,
    safeToSpend,
    forecast,
    budgetsSummary,
    healthSummary,
    monthlyBurnPaise,
    yearlyCommitmentPaise,
    upcomingRenewals,
    accountsOverview,
    goalsSummary,
    cautiousMode,
    setCautiousMode,
    openQuickAdd,
    openSubscriptionModal,
    openAffordability,
    paySubscriptionNow,
    setActiveScreen,
    navigateToTransactionsFiltered,
    t,
  } = useApp();

  const lang = state.preferences.language;
  const monthKey = getMonthKey(today);
  const monthLabel = formatMonthLabel(monthKey, lang);

  const wasteReport = useMemo(
    () => analyzeSubscriptionWaste(state.subscriptions),
    [state.subscriptions]
  );

  const detectedSubs = useMemo(
    () => detectPotentialSubscriptions(scopedTransactions, state.subscriptions),
    [scopedTransactions, state.subscriptions]
  );

  const unpaidBillsCount = useMemo(
    () =>
      state.bills.filter(
        (b) => b.workspace === 'personal' && b.status === 'unpaid'
      ).length,
    [state.bills]
  );

  // Build daily cumulative spend points for the Month-End Forecast SVG Curve
  const burnCurveData = useMemo(() => {
    const totalDays = forecast.daysInMonth;
    const currentDay = Math.max(1, Math.min(totalDays, forecast.dayOfMonth));
    const dailyExpenses = new Array<number>(totalDays + 1).fill(0);

    for (const tx of scopedTransactions) {
      if (tx.type !== 'expense') continue;
      if (getMonthKey(tx.date) !== monthKey) continue;
      if (tx.date > today) continue;
      const d = parseDateParts(tx.date)?.day ?? 1;
      if (d >= 1 && d <= totalDays) {
        dailyExpenses[d] += tx.amountPaise;
      }
    }

    const actualPoints: Array<{ day: number; value: number }> = [];
    let running = 0;
    for (let d = 1; d <= currentDay; d += 1) {
      running += dailyExpenses[d];
      actualPoints.push({ day: d, value: running });
    }

    const maxVal = Math.max(
      forecast.projectedTotalPaise,
      forecast.availableBudgetPaise ?? 0,
      running,
      100_000
    ) * 1.12;

    const W = 440;
    const H = 140;
    const padX = 12;
    const padY = 14;
    const plotW = W - padX * 2;
    const plotH = H - padY * 2;

    const toX = (day: number) =>
      padX + ((day - 1) / Math.max(1, totalDays - 1)) * plotW;
    const toY = (val: number) =>
      padY + plotH - (Math.min(maxVal, Math.max(0, val)) / maxVal) * plotH;

    const actualPath = actualPoints
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(pt.day).toFixed(1)} ${toY(pt.value).toFixed(1)}`)
      .join(' ');

    const lastActualX = toX(currentDay);
    const lastActualY = toY(running);
    const areaPath =
      actualPoints.length > 0
        ? `${actualPath} L ${lastActualX.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${toX(1).toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
        : '';

    const projectedEndX = toX(totalDays);
    const projectedEndY = toY(forecast.projectedTotalPaise);
    const projectedPath = `M ${lastActualX.toFixed(1)} ${lastActualY.toFixed(1)} L ${projectedEndX.toFixed(1)} ${projectedEndY.toFixed(1)}`;

    const budgetY =
      forecast.availableBudgetPaise !== null
        ? toY(forecast.availableBudgetPaise)
        : null;

    return {
      W,
      H,
      actualPath,
      areaPath,
      projectedPath,
      lastActualX,
      lastActualY,
      projectedEndX,
      projectedEndY,
      budgetY,
      currentDay,
      totalDays,
    };
  }, [scopedTransactions, forecast, monthKey, today]);

  const activeDailyPaise = cautiousMode
    ? safeToSpend.cautiousDailyPaise
    : safeToSpend.dailyPaise;
  const activeRemainingPaise = cautiousMode
    ? safeToSpend.cautiousRemainingPaise
    : safeToSpend.remainingPaise;

  const usedPercent =
    safeToSpend.availableBudgetPaise && safeToSpend.availableBudgetPaise > 0
      ? Math.round((safeToSpend.spentThisMonthPaise / safeToSpend.availableBudgetPaise) * 100)
      : 0;
  const clampedRingPct = Math.max(0, Math.min(100, usedPercent));
  const ringR = 54;
  const ringCirc = 2 * Math.PI * ringR;
  const ringDashOffset = ringCirc - (clampedRingPct / 100) * ringCirc;
  const ringStroke =
    usedPercent >= 100 ? '#BE123C' : usedPercent >= 80 ? '#B45309' : '#4338CA';

  const recentTxs = useMemo(
    () =>
      [...scopedTransactions]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5),
    [scopedTransactions]
  );

  const healthColor =
    healthSummary.score >= 80
      ? 'text-[#047857] dark:text-[#34D399]'
      : healthSummary.score >= 65
        ? 'text-[#4338CA] dark:text-[#818CF8]'
        : healthSummary.score >= 45
          ? 'text-[#B45309] dark:text-[#FBBF24]'
          : 'text-[#BE123C] dark:text-[#FB7185]';

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            {t('overviewTitle')}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            {monthLabel} · {t('overviewSubtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={openAffordability}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl border border-[#4338CA]/30 dark:border-[#6366F1]/40 bg-[#EEF2FF] dark:bg-[#6366F1]/16 text-[#3730A3] dark:text-[#A5B4FC] hover:bg-[#E0E7FF] dark:hover:bg-[#6366F1]/25 text-xs font-semibold transition-colors cursor-pointer"
        >
          <Calculator className="w-4 h-4" />
          {t('affordabilityCta')}
        </button>
      </div>

      {/* HERO BENTO ROW 1: Safe-to-Spend SVG Ring (5 cols) + Month-End Burn Curve (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Card: Safe-to-Spend SVG Progress Ring */}
        <section
          data-tour="safe-to-spend"
          className="lg:col-span-5 pace-card rounded-2xl p-6 flex flex-col justify-between gap-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[#475569] dark:text-[#94A3B8]">
                {t('safeToSpendTitle')}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {t('daysLeftLabel', { days: safeToSpend.daysLeftIncludingToday })}
              </p>
            </div>

            {/* Interactive Standard | Cautious Segmented Toggle */}
            <div
              className="inline-flex items-center p-0.5 rounded-lg bg-[#F2F1EC] dark:bg-[#090C14] border border-[#E6E4DD] dark:border-[#1E293B]"
              role="group"
              aria-label="Safe to spend calculation mode"
            >
              <button
                type="button"
                onClick={() => setCautiousMode(false)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  !cautiousMode
                    ? 'bg-white dark:bg-[#171F30] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => setCautiousMode(true)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  cautiousMode
                    ? 'bg-white dark:bg-[#171F30] text-[#4338CA] dark:text-[#A5B4FC] shadow-xs'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                Cautious
              </button>
            </div>
          </div>

          {safeToSpend.hasBudget ? (
            <>
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="relative w-32 h-32 shrink-0">
                  <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
                    <circle
                      cx="64"
                      cy="64"
                      r={ringR}
                      fill="none"
                      stroke="currentColor"
                      className="text-[#E6E4DD] dark:text-[#1E293B]"
                      strokeWidth="10"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r={ringR}
                      fill="none"
                      stroke={ringStroke}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringDashOffset}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono text-xl font-bold">{usedPercent}%</span>
                    <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">of budget</span>
                  </div>
                </div>

                <div className="flex-1 text-center sm:text-left min-w-0">
                  <div className="monetary-value font-mono text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                    {activeDailyPaise !== null
                      ? formatINR(activeDailyPaise, { showDecimals: 'never', lang })
                      : '—'}
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                    {t('perDayRemaining')}
                    {cautiousMode && safeToSpend.unpaidRenewalsDuePaise > 0 && (
                      <span>
                        {' '}
                        · reserves{' '}
                        <span className="monetary-value font-mono font-semibold text-[#B45309] dark:text-[#FBBF24]">
                          {formatINR(safeToSpend.unpaidRenewalsDuePaise, {
                            showDecimals: 'never',
                            lang,
                          })}
                        </span>
                      </span>
                    )}
                  </p>
                  {budgetsSummary.overall.openingCarryOverPaise !== 0 && (
                    <p
                      className={`text-xs font-medium mt-2 ${
                        budgetsSummary.overall.openingCarryOverPaise > 0
                          ? 'text-[#047857] dark:text-[#34D399]'
                          : 'text-[#BE123C] dark:text-[#FB7185]'
                      }`}
                    >
                      Carry-over:{' '}
                      <span className="monetary-value font-mono font-semibold">
                        {formatINR(budgetsSummary.overall.openingCarryOverPaise, {
                          showSign: true,
                          showDecimals: 'never',
                          lang,
                        })}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#E6E4DD] dark:border-[#1E293B] text-xs">
                <div>
                  <span className="text-[#64748B] dark:text-[#94A3B8] block">
                    {t('availableBudgetLabel')}
                  </span>
                  <span className="monetary-value font-mono font-bold text-sm">
                    {formatINR(safeToSpend.availableBudgetPaise ?? 0, {
                      showDecimals: 'never',
                      lang,
                    })}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-[#94A3B8] block">
                    {t('spentThisMonthLabel')}
                  </span>
                  <span className="monetary-value font-mono font-bold text-sm">
                    {formatINR(safeToSpend.spentThisMonthPaise, {
                      showDecimals: 'never',
                      lang,
                    })}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-[#94A3B8] block">
                    {t('remainingBudgetLabel')}
                  </span>
                  <span
                    className={`monetary-value font-mono font-bold text-sm ${
                      (activeRemainingPaise ?? 0) < 0
                        ? 'text-[#BE123C] dark:text-[#FB7185]'
                        : 'text-[#047857] dark:text-[#34D399]'
                    }`}
                  >
                    {formatINR(activeRemainingPaise ?? 0, {
                      showDecimals: 'never',
                      lang,
                    })}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">{t('noBudgetSet')}</p>
              <button
                type="button"
                onClick={() => setActiveScreen('budgets')}
                className="px-4 py-2 rounded-xl bg-[#4338CA] dark:bg-[#6366F1] text-white text-xs font-semibold cursor-pointer"
              >
                {t('setBudgetNow')}
              </button>
            </div>
          )}
        </section>

        {/* Right Card: Month-End Forecast Daily Burn-Rate SVG Curve */}
        <section
          data-tour="forecast-curve"
          className="lg:col-span-7 pace-card rounded-2xl p-6 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-[#475569] dark:text-[#94A3B8]">
                {t('forecastTitle')}
              </h2>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="monetary-value font-mono text-2xl sm:text-3xl font-extrabold">
                  {formatINR(forecast.projectedTotalPaise, { showDecimals: 'never', lang })}
                </span>
                {forecast.deltaAgainstBudgetPaise !== null && (
                  <span
                    className={`text-xs font-semibold ${
                      forecast.isEarlyOverspendWarning
                        ? 'text-[#BE123C] dark:text-[#FB7185]'
                        : 'text-[#047857] dark:text-[#34D399]'
                    }`}
                  >
                    {forecast.isEarlyOverspendWarning
                      ? t('overByLabel', {
                          amount: formatINR(Math.abs(forecast.deltaAgainstBudgetPaise), {
                            showDecimals: 'never',
                            lang,
                          }),
                        })
                      : t('underByLabel', {
                          amount: formatINR(forecast.deltaAgainstBudgetPaise, {
                            showDecimals: 'never',
                            lang,
                          }),
                        })}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-[#4338CA] dark:bg-[#6366F1]" /> Actual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 border-t-2 border-dashed border-[#0EA5E9]" /> Projected
              </span>
              {forecast.availableBudgetPaise !== null && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 border-t-2 border-dashed border-[#B45309]" /> Budget Cap
                </span>
              )}
            </div>
          </div>

          {/* Live Daily Cumulative Burn-Rate SVG Curve */}
          <div className="w-full rounded-xl bg-[#F8F7F4] dark:bg-[#090C14] border border-[#E6E4DD] dark:border-[#1E293B] p-3">
            <svg
              viewBox={`0 0 ${burnCurveData.W} ${burnCurveData.H}`}
              className="w-full h-36 overflow-visible"
              role="img"
              aria-label="Daily cumulative spending and month-end forecast trajectory"
            >
              <defs>
                <linearGradient id="paceBurnArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366F1" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#6366F1" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Subtle grid lines */}
              <line x1="12" y1="45" x2="428" y2="45" stroke="currentColor" className="text-[#E6E4DD] dark:text-[#1E293B]" strokeWidth="1" />
              <line x1="12" y1="90" x2="428" y2="90" stroke="currentColor" className="text-[#E6E4DD] dark:text-[#1E293B]" strokeWidth="1" />

              {/* Budget Ceiling Line */}
              {burnCurveData.budgetY !== null && (
                <line
                  x1="12"
                  y1={burnCurveData.budgetY}
                  x2="428"
                  y2={burnCurveData.budgetY}
                  stroke="#B45309"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                />
              )}

              {/* Area fill under actual spend */}
              {burnCurveData.areaPath && (
                <path d={burnCurveData.areaPath} fill="url(#paceBurnArea)" />
              )}

              {/* Solid actual spend curve */}
              {burnCurveData.actualPath && (
                <path
                  d={burnCurveData.actualPath}
                  fill="none"
                  stroke="#4338CA"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Projected dashed curve */}
              <path
                d={burnCurveData.projectedPath}
                fill="none"
                stroke={forecast.isEarlyOverspendWarning ? '#BE123C' : '#0EA5E9'}
                strokeWidth="2.4"
                strokeDasharray="6 5"
                strokeLinecap="round"
              />

              {/* Today Marker */}
              <circle
                cx={burnCurveData.lastActualX}
                cy={burnCurveData.lastActualY}
                r="4.5"
                fill="#4338CA"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              {/* Month-End Projected Marker */}
              <circle
                cx={burnCurveData.projectedEndX}
                cy={burnCurveData.projectedEndY}
                r="4"
                fill={forecast.isEarlyOverspendWarning ? '#BE123C' : '#0EA5E9'}
              />
            </svg>
            <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] px-2 pt-1">
              <span>Day 1</span>
              <span>
                Today (Day {burnCurveData.currentDay})
              </span>
              <span>Day {burnCurveData.totalDays}</span>
            </div>
          </div>

          {/* Transparent A + B + C Formula Strip */}
          <div className="grid grid-cols-3 gap-3 text-xs pt-1">
            <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30]">
              <span className="text-[#64748B] dark:text-[#94A3B8] block truncate">
                A · {t('nonRecurringPaceLabel')}
              </span>
              <span className="monetary-value font-mono font-bold text-sm mt-0.5 block">
                {formatINR(forecast.projectedNonRecurringPaise, { showDecimals: 'never', lang })}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30]">
              <span className="text-[#64748B] dark:text-[#94A3B8] block truncate">
                B · {t('recurringRecordedLabel')}
              </span>
              <span className="monetary-value font-mono font-bold text-sm mt-0.5 block">
                {formatINR(forecast.recurringInMonthPaise, { showDecimals: 'never', lang })}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30]">
              <span className="text-[#64748B] dark:text-[#94A3B8] block truncate">
                C · {t('unpaidRenewalsLabel')}
              </span>
              <span className="monetary-value font-mono font-bold text-sm mt-0.5 block">
                {formatINR(forecast.unpaidRenewalsDuePaise, { showDecimals: 'never', lang })}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* BENTO ROW 2: Financial Health Score + Subscription Burn + Active Budget Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Financial Health Score Card */}
        <section className="pace-card rounded-2xl p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
              {t('healthScoreTitle')}
            </span>
            <ShieldCheck className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" />
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className={`font-mono text-3xl font-extrabold ${healthColor}`}>
              {healthSummary.score}
            </span>
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">/ 100 · {healthSummary.grade}</span>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
            {healthSummary.tip}
          </p>
          <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] pt-2 border-t border-[#E6E4DD] dark:border-[#1E293B]">
            <span>Needs {healthSummary.fiftyThirtyTwenty.needsPct}%</span>
            <span>Wants {healthSummary.fiftyThirtyTwenty.wantsPct}%</span>
            <span>Saved {healthSummary.fiftyThirtyTwenty.savingsPct}%</span>
          </div>
        </section>

        {/* Monthly Subscription Burn Card */}
        <section className="pace-card rounded-2xl p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
              {t('monthlyBurnTitle')}
            </span>
            <Repeat className="w-4 h-4 text-[#0EA5E9] dark:text-[#38BDF8]" />
          </div>
          <div>
            <div className="monetary-value font-mono text-3xl font-extrabold">
              {formatINR(monthlyBurnPaise, { showDecimals: 'never', lang })}
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
              {t('annualCommitmentLabel', {
                amount: formatINR(yearlyCommitmentPaise, { showDecimals: 'never', lang }),
              })}
            </p>
          </div>
          <div className="flex items-center justify-between text-xs pt-2 border-t border-[#E6E4DD] dark:border-[#1E293B]">
            {wasteReport.pausedAnnualSavingsPaise > 0 ? (
              <span className="text-[#047857] dark:text-[#34D399] font-medium">
                Saving{' '}
                <span className="monetary-value font-mono font-semibold">
                  {formatINR(wasteReport.pausedAnnualSavingsPaise, { showDecimals: 'never', lang })}
                </span>
                /yr paused
              </span>
            ) : (
              <span className="text-[#64748B] dark:text-[#94A3B8]">
                {t('activeCountLabel', {
                  count: state.subscriptions.filter((s) => s.status === 'active').length,
                })}
              </span>
            )}
            <button
              type="button"
              onClick={() => setActiveScreen('subscriptions')}
              className="font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
            >
              {t('viewAll')} →
            </button>
          </div>
        </section>

        {/* Active Budget Alerts Card */}
        <section className="pace-card rounded-2xl p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
              {t('budgetAlertsTitle')}
            </span>
            <AlertTriangle
              className={`w-4 h-4 ${
                budgetsSummary.alerts.length > 0
                  ? 'text-[#B45309] dark:text-[#FBBF24]'
                  : 'text-[#047857] dark:text-[#34D399]'
              }`}
            />
          </div>

          {budgetsSummary.alerts.length > 0 ? (
            <div className="space-y-2">
              {budgetsSummary.alerts.slice(0, 3).map((al) => (
                <button
                  key={al.scope}
                  type="button"
                  onClick={() =>
                    al.scope === 'overall'
                      ? setActiveScreen('budgets')
                      : navigateToTransactionsFiltered(al.scope)
                  }
                  className="w-full flex items-center justify-between text-xs py-1.5 hover:underline cursor-pointer text-left"
                >
                  <span className="font-semibold">
                    {al.scope === 'overall'
                      ? t('overallMonthlyBudget')
                      : translateCategory(lang, al.scope)}
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      al.status === 'exceeded'
                        ? 'text-[#BE123C] dark:text-[#FB7185]'
                        : 'text-[#B45309] dark:text-[#FBBF24]'
                    }`}
                  >
                    {Math.round(al.evaluation.percentUsed ?? 0)}% ·{' '}
                    {al.status === 'exceeded' ? t('statusExceeded') : t('statusWarning')}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-[#047857] dark:text-[#34D399] py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t('allBudgetsHealthy')}</span>
            </div>
          )}

          <div className="flex items-center justify-end text-xs pt-2 border-t border-[#E6E4DD] dark:border-[#1E293B]">
            <button
              type="button"
              onClick={() => setActiveScreen('budgets')}
              className="font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
            >
              {t('navBudgets')} →
            </button>
          </div>
        </section>
      </div>

      {/* Recurring Expense Auto-Detection Suggestion Banner (Deterministic) */}
      {detectedSubs.length > 0 && (
        <div className="pace-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 bg-[#EEF2FF]/60 dark:bg-[#6366F1]/10 border-[#4338CA]/25 dark:border-[#6366F1]/30">
          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <Sparkles className="w-4 h-4 text-[#4338CA] dark:text-[#A5B4FC] shrink-0" />
            <span>
              <strong>Recurring expense detected:</strong> &ldquo;{detectedSubs[0].suggestedName}&rdquo; appeared across{' '}
              {detectedSubs[0].occurrences} months (~
              <span className="monetary-value font-mono font-semibold">
                {formatINR(detectedSubs[0].averageAmountPaise, { showDecimals: 'never', lang })}
              </span>
              ). Track it on Renewal Radar?
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              openSubscriptionModal(null, {
                name: detectedSubs[0].suggestedName,
                amountPaise: detectedSubs[0].averageAmountPaise,
                category: detectedSubs[0].category,
                cycle: 'monthly',
                nextRenewalDate: today,
                status: 'active',
              })
            }
            className="px-3.5 py-2 rounded-xl bg-[#4338CA] dark:bg-[#6366F1] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Track as Subscription
          </button>
        </div>
      )}

      {/* BENTO ROW 3: Accounts / Goals / Bills Quick Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setActiveScreen('accounts')}
          className="pace-card rounded-2xl p-4 text-left hover:border-[#4338CA] dark:hover:border-[#6366F1] transition-colors cursor-pointer flex items-center justify-between gap-3"
        >
          <div>
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8] block">Tracked Net Worth</span>
            <span className="monetary-value font-mono text-lg font-bold">
              {formatINR(accountsOverview.netWorthPaise, { showDecimals: 'never', lang })}
            </span>
          </div>
          <CreditCard className="w-5 h-5 text-[#4338CA] dark:text-[#818CF8]" />
        </button>

        <button
          type="button"
          onClick={() => setActiveScreen('goals')}
          className="pace-card rounded-2xl p-4 text-left hover:border-[#4338CA] dark:hover:border-[#6366F1] transition-colors cursor-pointer flex items-center justify-between gap-3"
        >
          <div>
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8] block">Savings Goals Funded</span>
            <span className="monetary-value font-mono text-lg font-bold">
              {formatINR(goalsSummary.totalSavedPaise, { showDecimals: 'never', lang })}
              <span className="text-xs font-normal text-[#64748B] ml-1.5">
                ({goalsSummary.overallProgressPercent}%)
              </span>
            </span>
          </div>
          <Target className="w-5 h-5 text-[#047857] dark:text-[#34D399]" />
        </button>

        <button
          type="button"
          onClick={() => setActiveScreen('bills')}
          className="pace-card rounded-2xl p-4 text-left hover:border-[#4338CA] dark:hover:border-[#6366F1] transition-colors cursor-pointer flex items-center justify-between gap-3"
        >
          <div>
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8] block">Upcoming Bills</span>
            <span className="font-mono text-lg font-bold">
              {unpaidBillsCount} unpaid
            </span>
          </div>
          <Receipt className="w-5 h-5 text-[#B45309] dark:text-[#FBBF24]" />
        </button>
      </div>

      {/* BENTO ROW 4: Upcoming Renewals + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Upcoming Renewals */}
        <section className="lg:col-span-5 pace-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" />
              {t('upcomingRenewalsTitle')}
            </h2>
            <button
              type="button"
              onClick={() => setActiveScreen('subscriptions')}
              className="text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
            >
              {t('viewAll')}
            </button>
          </div>

          {upcomingRenewals.length > 0 ? (
            <div className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]">
              {upcomingRenewals.slice(0, 4).map(({ subscription, info }) => (
                <div key={subscription.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{subscription.name}</p>
                    <p
                      className={`text-xs ${
                        info.urgency === 'overdue'
                          ? 'text-[#BE123C] dark:text-[#FB7185] font-semibold'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
                      }`}
                    >
                      {info.urgency === 'overdue'
                        ? t('overdueByDays', { days: Math.abs(info.daysUntil ?? 0) })
                        : info.daysUntil === 0
                          ? t('dueToday')
                          : t('dueInDays', { days: info.daysUntil ?? 0 })}{' '}
                      · {formatShortDate(subscription.nextRenewalDate, lang)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="monetary-value font-mono text-sm font-bold">
                      {formatINR(subscription.amountPaise, { lang })}
                    </span>
                    {info.isEligibleToMarkPaid && (
                      <button
                        type="button"
                        onClick={() => paySubscriptionNow(subscription.id)}
                        className="px-3 py-1.5 min-h-[34px] rounded-lg bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {t('markPaid')}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] py-6 text-center">
              {t('noUpcomingRenewals')}
            </p>
          )}
        </section>

        {/* Recent Transactions */}
        <section className="lg:col-span-7 pace-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" />
              {t('recentTransactionsTitle')}
            </h2>
            <button
              type="button"
              onClick={() => setActiveScreen('transactions')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
            >
              {t('viewAll')} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentTxs.length > 0 ? (
            <div className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]">
              {recentTxs.map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {tx.note || translateCategory(lang, tx.category)}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {translateCategory(lang, tx.category)} · {formatShortDate(tx.date, lang)}
                      {tx.recurring ? ` · ${t('recurring')}` : ''}
                    </p>
                  </div>
                  <span
                    className={`monetary-value font-mono text-sm font-bold shrink-0 ${
                      tx.type === 'income'
                        ? 'text-[#047857] dark:text-[#34D399]'
                        : tx.type === 'transfer'
                          ? 'text-[#0EA5E9] dark:text-[#38BDF8]'
                          : 'text-[#0F172A] dark:text-[#F8FAFC]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄ ' : '-'}
                    {formatINR(tx.amountPaise, { lang })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">{t('noTransactionsYet')}</p>
              <button
                type="button"
                onClick={() => openQuickAdd(null)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4338CA] dark:bg-[#6366F1] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t('logFirstTransaction')}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
