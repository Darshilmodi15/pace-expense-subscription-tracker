import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, FileDown, Lightbulb } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { calculateRangeAnalytics, type AnalyticsRange } from '../domain/analytics';
import { downloadFinancialPdfReport } from '../domain/pdfReport';
import { formatCompactINR, formatINR } from '../domain/money';
import { formatMonthLabel, formatShortMonthOnly } from '../domain/dates';
import { translateCategory } from '../i18n/translations';
import { formatFinancialInsight } from '../utils/formatInsight';

const CATEGORY_COLORS: Record<string, string> = {
  Rent: '#3B82F6',
  Food: '#2EE6A6',
  Shopping: '#F59E0B',
  Travel: '#A78BFA',
  Bills: '#38BDF8',
  Other: '#94A3B8',
};

type RangeChoice = 'month' | AnalyticsRange;

export const AnalyticsScreen: React.FC = () => {
  const {
    state,
    today,
    workspaceMode,
    scopedTransactions,
    analytics,
    resolvedTheme,
    navigateToTransactionsFiltered,
    pushToast,
    t,
  } = useApp();
  const lang = state.preferences.language;

  const [rangeChoice, setRangeChoice] = useState<RangeChoice>('month');

  const rangeSummary = useMemo(() => {
    if (rangeChoice === 'month') return null;
    return calculateRangeAnalytics(scopedTransactions, today, rangeChoice);
  }, [rangeChoice, scopedTransactions, today]);

  const totalIncomePaise = rangeSummary ? rangeSummary.incomePaise : analytics.totalIncomePaise;
  const totalExpensePaise = rangeSummary ? rangeSummary.expensePaise : analytics.totalExpensePaise;
  const netSavingsPaise = rangeSummary ? rangeSummary.netPaise : analytics.netSavingsPaise;
  const savingsRatePercent = rangeSummary
    ? rangeSummary.savingsRatePercent
    : analytics.savingsRatePercent;
  const trendPoints = rangeSummary ? rangeSummary.trendPoints : analytics.monthlyTrend;

  const displayCategories = useMemo(() => {
    if (!rangeSummary) return analytics.categoryBreakdown;
    return rangeSummary.categoryTotals.map((item) => ({
      category: item.category,
      amountPaise: item.amountPaise,
      sharePercent: item.sharePercent,
      changePercent: null as number | null,
    }));
  }, [rangeSummary, analytics.categoryBreakdown]);

  const topCategories = displayCategories.filter((c) => c.amountPaise > 0).slice(0, 4);

  const insightText = formatFinancialInsight(analytics.insight, lang);

  // Compute chart scaling for Income vs Expense grouped bar chart
  const maxTrendVal = Math.max(
    100_000,
    ...trendPoints.map((m) => Math.max(m.incomePaise, m.expensePaise))
  );

  const chartHeight = 200;
  const chartTopPad = 16;
  const chartBottomPad = 28;
  const usableHeight = chartHeight - chartTopPad - chartBottomPad;

  const incomeBarColor = resolvedTheme === 'dark' ? '#2EE6A6' : '#0A875D';
  const expenseBarColor = resolvedTheme === 'dark' ? '#64748B' : '#94A3B8';
  const gridStroke = resolvedTheme === 'dark' ? '#252A34' : '#E4E7EC';
  const axisTextColor = resolvedTheme === 'dark' ? '#848E9F' : '#6B7280';

  const handleDownloadPdf = () => {
    const res = downloadFinancialPdfReport(state, today, workspaceMode);
    pushToast({ message: `Downloaded ${res.filename}`, tone: 'success' });
  };

  const rangeOptions: Array<{ value: RangeChoice; label: string }> = [
    { value: 'month', label: 'This Month' },
    { value: '30d', label: '30D' },
    { value: '90d', label: '90D' },
    { value: '6m', label: '6M' },
    { value: '12m', label: '12M' },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Range Selector + PDF Report Action */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {t('analyticsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
            {rangeSummary
              ? `${rangeSummary.startDate} to ${rangeSummary.endDate}`
              : `${t('analyticsSubtitle')} · ${formatMonthLabel(analytics.monthKey, lang)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Analytics time range"
            className="inline-flex items-center p-1 rounded-xl bg-[#EEF1F5] dark:bg-[#1C2028]"
          >
            {rangeOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRangeChoice(opt.value)}
                aria-pressed={rangeChoice === opt.value}
                className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  rangeChoice === opt.value
                    ? 'bg-white dark:bg-[#2A303C] text-[#10141B] dark:text-[#F3F5F8] shadow-xs'
                    : 'text-[#6B7280] dark:text-[#9AA3B2]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] bg-white dark:bg-[#15181E] hover:bg-[#EEF1F5] dark:hover:bg-[#1E232D] text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-4 h-4 text-[#0A875D] dark:text-[#2EE6A6]" aria-hidden="true" />
            <span>PDF Report</span>
          </button>
        </div>
      </div>

      {/* Insight & Anomaly Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section
          className={`${
            analytics.anomalies.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
          } rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 flex items-start gap-3.5`}
        >
          <Lightbulb
            className="w-5 h-5 shrink-0 mt-0.5 text-[#0A875D] dark:text-[#2EE6A6]"
            aria-hidden="true"
          />
          <div>
            <h2 className="text-xs font-semibold text-[#6B7280] dark:text-[#848E9F]">
              {t('insightTitle')}
            </h2>
            <p className="mt-1 text-sm sm:text-base font-medium leading-relaxed">
              {insightText}
            </p>
          </div>
        </section>

        {analytics.anomalies.length > 0 && (
          <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#15181E] border border-amber-300/80 dark:border-amber-700/50 p-5 flex items-start gap-3">
            <AlertTriangle
              className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <h2 className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                Spending Pace Anomaly
              </h2>
              <p className="mt-1 text-sm leading-snug">
                <strong>{translateCategory(lang, analytics.anomalies[0].category)}</strong> is{' '}
                <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                  +{analytics.anomalies[0].deviationPercent}%
                </span>{' '}
                above your historical monthly average (
                <span className="font-mono tabular-nums">
                  {formatINR(analytics.anomalies[0].baselineAvgPaise, { lang })}
                </span>
                ).
              </p>
              <button
                type="button"
                onClick={() => navigateToTransactionsFiltered(analytics.anomalies[0].category)}
                className="mt-2 text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Inspect transactions</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Top 4 KPI Summary Strip */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">{t('totalIncome')}</div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums text-[#0A875D] dark:text-[#2EE6A6]">
            {formatINR(totalIncomePaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">{t('totalExpenses')}</div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums">
            {formatINR(totalExpensePaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">{t('netSavings')}</div>
          <div
            className={`mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums ${
              netSavingsPaise < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-[#0A875D] dark:text-[#2EE6A6]'
            }`}
          >
            {formatINR(netSavingsPaise, { lang, showSign: true })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">{t('savingsRate')}</div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums">
            {savingsRatePercent !== null ? `${savingsRatePercent}%` : '—'}
          </div>
        </div>
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Monthly Income vs Expense Trend */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold">{t('incomeVsExpenseTitle')}</h2>
            <div className="flex items-center gap-4 text-xs text-[#6B7280] dark:text-[#848E9F]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs inline-block"
                  style={{ backgroundColor: incomeBarColor }}
                />
                <span>{t('income')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs inline-block"
                  style={{ backgroundColor: expenseBarColor }}
                />
                <span>{t('expense')}</span>
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 560 ${chartHeight}`}
              className="w-full h-auto min-w-[340px]"
              role="img"
              aria-label={t('incomeVsExpenseTitle')}
            >
              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                const y = chartTopPad + usableHeight * (1 - step);
                const val = Math.round(maxTrendVal * step);
                return (
                  <g key={step}>
                    <line
                      x1="54"
                      x2="550"
                      y1={y}
                      y2={y}
                      stroke={gridStroke}
                      strokeWidth="1"
                    />
                    <text
                      x="48"
                      y={y + 3.5}
                      textAnchor="end"
                      fill={axisTextColor}
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                    >
                      {formatCompactINR(val)}
                    </text>
                  </g>
                );
              })}

              {/* Grouped Bars */}
              {trendPoints.map((point, idx) => {
                const slotWidth = (550 - 62) / Math.max(1, trendPoints.length);
                const centerX = 62 + slotWidth * idx + slotWidth / 2;
                const barW = Math.min(20, slotWidth * 0.28);
                const incH = Math.max(
                  point.incomePaise > 0 ? 2 : 0,
                  (point.incomePaise / maxTrendVal) * usableHeight
                );
                const expH = Math.max(
                  point.expensePaise > 0 ? 2 : 0,
                  (point.expensePaise / maxTrendVal) * usableHeight
                );
                const baseY = chartTopPad + usableHeight;

                return (
                  <g key={point.monthKey}>
                    <rect
                      x={centerX - barW - 2}
                      y={baseY - incH}
                      width={barW}
                      height={incH}
                      rx="3"
                      fill={incomeBarColor}
                    >
                      <title>
                        {formatMonthLabel(point.monthKey, lang)} {t('income')}:{' '}
                        {formatINR(point.incomePaise, { lang })}
                      </title>
                    </rect>
                    <rect
                      x={centerX + 2}
                      y={baseY - expH}
                      width={barW}
                      height={expH}
                      rx="3"
                      fill={expenseBarColor}
                    >
                      <title>
                        {formatMonthLabel(point.monthKey, lang)} {t('expense')}:{' '}
                        {formatINR(point.expensePaise, { lang })}
                      </title>
                    </rect>
                    <text
                      x={centerX}
                      y={chartHeight - 8}
                      textAnchor="middle"
                      fill={axisTextColor}
                      fontSize="10"
                    >
                      {formatShortMonthOnly(point.monthKey, lang)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Top Categories with Click-to-Drill-Down */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold">{t('topCategoriesTitle')}</h2>
            <span className="text-xs text-[#6B7280] dark:text-[#848E9F]">Click to filter</span>
          </div>
          {topCategories.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#6B7280] dark:text-[#848E9F]">
              {t('noTransactionsYet')}
            </p>
          ) : (
            <ul className="space-y-3">
              {topCategories.map((item) => {
                const color = CATEGORY_COLORS[item.category] ?? '#2EE6A6';
                return (
                  <li key={item.category}>
                    <button
                      type="button"
                      onClick={() => navigateToTransactionsFiltered(item.category)}
                      className="w-full text-left p-2 -mx-2 rounded-xl hover:bg-[#F6F7F9] dark:hover:bg-[#1A1E26] transition-colors space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-medium inline-flex items-center gap-1">
                          <span>{translateCategory(lang, item.category)}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#848E9F]" />
                        </span>
                        <span className="font-mono font-semibold tabular-nums">
                          {formatINR(item.amountPaise, { lang })}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#EEF1F5] dark:bg-[#232833] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(4, Math.round(item.sharePercent))}%`,
                            backgroundColor: color,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#848E9F] font-mono tabular-nums">
                        <span>{Math.round(item.sharePercent)}%</span>
                        <span>
                          {item.changePercent === null
                            ? rangeSummary
                              ? `${rangeSummary.range.toUpperCase()} window`
                              : t('noPrevMonthData')
                            : `${item.changePercent > 0 ? '+' : ''}${item.changePercent}% ${t('vsLastMonth')}`}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Full Category Breakdown Table */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 sm:p-6">
        <h2 className="text-base font-semibold mb-4">{t('categoryBreakdownTitle')}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E4E7EC] dark:border-[#252A34] text-xs text-[#6B7280] dark:text-[#848E9F]">
                <th className="py-2.5 pr-4 font-medium">{t('fieldCategory')}</th>
                <th className="py-2.5 px-3 text-right font-medium">{t('spentCol')}</th>
                <th className="py-2.5 px-3 text-right font-medium">%</th>
                <th className="py-2.5 pl-3 text-right font-medium">{t('vsLastMonth')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-[#252A34] font-mono text-xs sm:text-sm tabular-nums">
              {displayCategories.map((item) => (
                <tr
                  key={item.category}
                  className="hover:bg-[#F6F7F9]/70 dark:hover:bg-[#1A1E26]/60 transition-colors"
                >
                  <td className="py-3 pr-4 font-sans font-medium">
                    <button
                      type="button"
                      onClick={() => navigateToTransactionsFiltered(item.category)}
                      className="inline-flex items-center gap-1 hover:text-[#0A875D] dark:hover:text-[#2EE6A6] cursor-pointer"
                    >
                      <span>{translateCategory(lang, item.category)}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                    </button>
                  </td>
                  <td className="py-3 px-3 text-right font-semibold">
                    {formatINR(item.amountPaise, { lang })}
                  </td>
                  <td className="py-3 px-3 text-right text-[#6B7280] dark:text-[#848E9F]">
                    {Math.round(item.sharePercent)}%
                  </td>
                  <td
                    className={`py-3 pl-3 text-right ${
                      item.changePercent !== null && item.changePercent > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : item.changePercent !== null && item.changePercent < 0
                          ? 'text-[#0A875D] dark:text-[#2EE6A6]'
                          : 'text-[#6B7280] dark:text-[#848E9F]'
                    }`}
                  >
                    {item.changePercent === null
                      ? '—'
                      : `${item.changePercent > 0 ? '+' : ''}${item.changePercent}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
