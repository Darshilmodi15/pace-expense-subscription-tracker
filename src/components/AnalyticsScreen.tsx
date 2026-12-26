import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  FileDown,
  HeartPulse,
  Lightbulb,
  Lock,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { calculateRangeAnalytics, type AnalyticsRange } from '../domain/analytics';
import { computeNiceMaxTick } from '../domain/smartParser';
import { checkEntitlement } from '../domain/entitlements';
import { formatCompactINR, formatINR } from '../domain/money';
import { formatMonthLabel, formatShortMonthOnly } from '../domain/dates';
import { translateCategory } from '../i18n/translations';
import { formatFinancialInsight } from '../utils/formatInsight';

const CATEGORY_COLORS: Record<string, string> = {
  Food: '#F97316',
  Rent: '#6366F1',
  Travel: '#0EA5E9',
  Shopping: '#EC4899',
  Bills: '#EAB308',
  Other: '#8B5CF6',
};

type RangeChoice = 'month' | AnalyticsRange;

export const AnalyticsScreen: React.FC = () => {
  const {
    state,
    today,
    workspaceMode,
    scopedTransactions,
    analytics,
    budgetsSummary,
    healthSummary,
    resolvedTheme,
    navigateToTransactionsFiltered,
    pushToast,
    setPlanPreview,
    t,
  } = useApp();
  const lang = state.preferences.language;

  const [rangeChoice, setRangeChoice] = useState<RangeChoice>('month');
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  const pdfEntitlement = checkEntitlement(state.planId, 'pdf_reports');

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

  const nonZeroCategories = useMemo(
    () => displayCategories.filter((c) => c.amountPaise > 0),
    [displayCategories]
  );

  // Interactive SVG Donut Chart geometry
  const donutSegments = useMemo(() => {
    const r = 72;
    const circumference = 2 * Math.PI * r;
    const total = Math.max(1, nonZeroCategories.reduce((s, c) => s + c.amountPaise, 0));
    let offset = 0;
    return nonZeroCategories.map((item) => {
      const fraction = item.amountPaise / total;
      const dashLen = fraction * circumference;
      const seg = {
        ...item,
        color: CATEGORY_COLORS[item.category] ?? '#6366F1',
        dashArray: `${Math.max(0, dashLen - 2)} ${circumference}`,
        dashOffset: -offset,
      };
      offset += dashLen;
      return seg;
    });
  }, [nonZeroCategories]);

  const activeDonutItem = useMemo(
    () =>
      hoveredCategory
        ? donutSegments.find((s) => s.category === hoveredCategory) ?? null
        : null,
    [hoveredCategory, donutSegments]
  );

  // Combo chart scaling with crisp rounded Y-axis ticks
  const maxRawTrend = Math.max(
    100_000,
    ...trendPoints.map((m) => Math.max(m.incomePaise, m.expensePaise))
  );
  const maxTrendVal = computeNiceMaxTick(maxRawTrend);

  const chartHeight = 230;
  const chartTopPad = 20;
  const chartBottomPad = 32;
  const usableHeight = chartHeight - chartTopPad - chartBottomPad;

  const incomeBarColor = resolvedTheme === 'dark' ? '#34D399' : '#047857';
  const expenseBarColor = resolvedTheme === 'dark' ? '#6366F1' : '#4338CA';
  const netLineColor = resolvedTheme === 'dark' ? '#38BDF8' : '#0EA5E9';
  const gridStroke = resolvedTheme === 'dark' ? '#1E293B' : '#E6E4DD';
  const axisTextColor = resolvedTheme === 'dark' ? '#94A3B8' : '#64748B';

  const netLinePath = useMemo(() => {
    if (trendPoints.length === 0) return '';
    const slotWidth = (550 - 62) / Math.max(1, trendPoints.length);
    const baseY = chartTopPad + usableHeight;
    return trendPoints
      .map((pt, idx) => {
        const cx = 62 + slotWidth * idx + slotWidth / 2;
        const clampedNet = Math.max(0, pt.netPaise);
        const y = baseY - (clampedNet / maxTrendVal) * usableHeight;
        return `${idx === 0 ? 'M' : 'L'} ${cx.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [trendPoints, maxTrendVal, usableHeight]);

  const insightText = formatFinancialInsight(analytics.insight, lang);

  const handleDownloadPdf = async () => {
    if (!pdfEntitlement.allowed) {
      pushToast({
        message: 'PDF export requires Personal Pro or higher. Switch preview tier to unlock.',
        tone: 'warning',
      });
      return;
    }
    setPdfBusy(true);
    try {
      const { downloadFinancialPdfReport } = await import('../domain/pdfReport');
      const res = downloadFinancialPdfReport(state, today, workspaceMode);
      pushToast({ message: `Downloaded ${res.filename}`, tone: 'success' });
    } catch {
      pushToast({ message: 'Could not generate PDF report.', tone: 'error' });
    } finally {
      setPdfBusy(false);
    }
  };

  const rangeOptions: Array<{ value: RangeChoice; label: string }> = [
    { value: 'month', label: 'This Month' },
    { value: '30d', label: '30D' },
    { value: '90d', label: '90D' },
    { value: '6m', label: '6M' },
    { value: '12m', label: '12M' },
  ];

  const hoveredPoint =
    hoveredPointIdx !== null && trendPoints[hoveredPointIdx]
      ? trendPoints[hoveredPointIdx]
      : null;

  return (
    <div className="space-y-6">
      {/* Header + Range Selector + PDF Action */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {t('analyticsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            {rangeSummary
              ? `${rangeSummary.startDate} to ${rangeSummary.endDate}`
              : `${t('analyticsSubtitle')} · ${formatMonthLabel(analytics.monthKey, lang)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Analytics time range"
            className="inline-flex items-center p-1 rounded-xl bg-[#F2F1EC] dark:bg-[#171F30]"
          >
            {rangeOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setRangeChoice(opt.value);
                  setHoveredPointIdx(null);
                }}
                aria-pressed={rangeChoice === opt.value}
                className={`min-h-[34px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  rangeChoice === opt.value
                    ? 'bg-white dark:bg-[#232F46] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={pdfBusy}
            onClick={handleDownloadPdf}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#1E293B] bg-white dark:bg-[#111623] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            {pdfEntitlement.allowed ? (
              <FileDown className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
            ) : (
              <Lock className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
            )}
            <span>{pdfBusy ? 'Generating…' : 'PDF Report'}</span>
          </button>
        </div>
      </div>

      {!pdfEntitlement.allowed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 px-4 py-3 text-xs text-[#B45309] dark:text-[#FBBF24]">
          <span>PDF statements require Personal Pro or Business preview tier.</span>
          <button
            type="button"
            onClick={() => setPlanPreview('personal_pro')}
            className="px-3 py-1 rounded-lg bg-[#4338CA] text-white font-semibold cursor-pointer"
          >
            Preview Personal Pro
          </button>
        </div>
      )}

      {/* Top 4 KPI Summary Strip */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{t('totalIncome')}</div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums text-[#047857] dark:text-[#34D399] monetary-value">
            {formatINR(totalIncomePaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{t('totalExpenses')}</div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
            {formatINR(totalExpensePaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{t('netSavings')}</div>
          <div
            className={`mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums monetary-value ${
              netSavingsPaise < 0
                ? 'text-[#BE123C] dark:text-[#FB7185]'
                : 'text-[#047857] dark:text-[#34D399]'
            }`}
          >
            {formatINR(netSavingsPaise, { lang, showSign: true })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{t('savingsRate')}</div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums text-[#4338CA] dark:text-[#A5B4FC]">
            {savingsRatePercent !== null ? `${savingsRatePercent}%` : '—'}
          </div>
        </div>
      </section>

      {/* TRUE 3-CHART INTERACTIVE ANALYTICS STUDIO */}
      <div data-tour="analytics-charts" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* CHART 1: Interactive Category-Wise Spending Donut Chart */}
        <section className="lg:col-span-5 pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {t('categoryBreakdownTitle')}
            </h2>
            <span className="text-xs text-[#64748B]">Click slice to drill down</span>
          </div>

          {donutSegments.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#64748B]">{t('noTransactionsYet')}</p>
          ) : (
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5">
              {/* Donut SVG */}
              <div className="relative w-44 h-44 shrink-0">
                <svg
                  viewBox="0 0 180 180"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label="Category spending distribution donut chart"
                >
                  <circle
                    cx="90"
                    cy="90"
                    r="72"
                    fill="none"
                    stroke={resolvedTheme === 'dark' ? '#171F30' : '#F2F1EC'}
                    strokeWidth="20"
                  />
                  {donutSegments.map((seg) => {
                    const isActive = hoveredCategory === seg.category;
                    const isDimmed = hoveredCategory !== null && !isActive;
                    return (
                      <circle
                        key={seg.category}
                        cx="90"
                        cy="90"
                        r="72"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={isActive ? 24 : 20}
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                        opacity={isDimmed ? 0.35 : 1}
                        className="transition-all duration-200 cursor-pointer"
                        onMouseEnter={() => setHoveredCategory(seg.category)}
                        onMouseLeave={() => setHoveredCategory(null)}
                        onClick={() => navigateToTransactionsFiltered(seg.category)}
                      >
                        <title>
                          {translateCategory(lang, seg.category)}:{' '}
                          {formatINR(seg.amountPaise, { lang })} ({Math.round(seg.sharePercent)}%)
                        </title>
                      </circle>
                    );
                  })}
                </svg>

                {/* Center Label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                  <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] truncate max-w-[110px]">
                    {activeDonutItem
                      ? translateCategory(lang, activeDonutItem.category)
                      : t('totalExpenses')}
                  </span>
                  <span className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                    {formatCompactINR(activeDonutItem ? activeDonutItem.amountPaise : totalExpensePaise)}
                  </span>
                  {activeDonutItem && (
                    <span className="text-[11px] font-mono font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
                      {Math.round(activeDonutItem.sharePercent)}%
                    </span>
                  )}
                </div>
              </div>

              {/* Interactive Legend */}
              <ul className="w-full space-y-1.5 flex-1">
                {donutSegments.map((seg) => {
                  const isActive = hoveredCategory === seg.category;
                  return (
                    <li key={seg.category}>
                      <button
                        type="button"
                        onMouseEnter={() => setHoveredCategory(seg.category)}
                        onMouseLeave={() => setHoveredCategory(null)}
                        onClick={() => navigateToTransactionsFiltered(seg.category)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#EEF2FF] dark:bg-[#171F30]'
                            : 'hover:bg-[#F8F7F4] dark:hover:bg-[#171F30]/60'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            {translateCategory(lang, seg.category)}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums text-[#475569] dark:text-[#94A3B8] shrink-0 monetary-value">
                          {formatINR(seg.amountPaise, { lang, showDecimals: 'never' })}{' '}
                          <span className="text-[11px] opacity-75">
                            ({Math.round(seg.sharePercent)}%)
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        {/* CHART 2: Monthly Income vs Expense Grouped Bar + Net Savings Trend Line Combo Chart */}
        <section className="lg:col-span-7 pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {t('incomeVsExpenseTitle')}
            </h2>
            <div className="flex flex-wrap items-center gap-3.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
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
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3 h-0.5 inline-block rounded-full"
                  style={{ backgroundColor: netLineColor }}
                />
                <span>Net Saved</span>
              </span>
            </div>
          </div>

          {/* Floating dark hover summary strip */}
          <div className="min-h-[34px] mb-2 flex items-center">
            {hoveredPoint ? (
              <div className="inline-flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-1.5 rounded-xl bg-[#0F172A] dark:bg-[#171F30] text-white text-xs font-mono tabular-nums shadow-sm monetary-value">
                <span className="font-sans font-semibold text-[#A5B4FC]">
                  {hoveredPoint.monthKey.includes('–') || hoveredPoint.monthKey.length > 7
                    ? hoveredPoint.monthKey
                    : formatMonthLabel(hoveredPoint.monthKey, lang, true)}
                </span>
                <span className="text-[#34D399]">
                  In: {formatINR(hoveredPoint.incomePaise, { lang, showDecimals: 'never' })}
                </span>
                <span className="text-[#A5B4FC]">
                  Out: {formatINR(hoveredPoint.expensePaise, { lang, showDecimals: 'never' })}
                </span>
                <span className="text-[#38BDF8]">
                  Net: {formatINR(hoveredPoint.netPaise, { lang, showSign: true, showDecimals: 'never' })}
                </span>
                {hoveredPoint.incomePaise > 0 && (
                  <span className="text-slate-300">
                    ({Math.round((hoveredPoint.netPaise / hoveredPoint.incomePaise) * 100)}%)
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs text-[#64748B]">
                Hover or tap any column to inspect income, expense &amp; net savings rate.
              </span>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 560 ${chartHeight}`}
              className="w-full h-auto min-w-[340px]"
              role="img"
              aria-label={t('incomeVsExpenseTitle')}
            >
              {/* Horizontal crisp grid lines */}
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
                      strokeDasharray={step === 0 ? undefined : '3 3'}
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
                  point.incomePaise > 0 ? 3 : 0,
                  (point.incomePaise / maxTrendVal) * usableHeight
                );
                const expH = Math.max(
                  point.expensePaise > 0 ? 3 : 0,
                  (point.expensePaise / maxTrendVal) * usableHeight
                );
                const baseY = chartTopPad + usableHeight;
                const isHovered = hoveredPointIdx === idx;
                const xLabel =
                  point.monthKey.length > 7
                    ? point.monthKey.slice(5)
                    : formatShortMonthOnly(point.monthKey, lang);

                return (
                  <g
                    key={point.monthKey}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredPointIdx(idx)}
                    onMouseLeave={() => setHoveredPointIdx(null)}
                    onClick={() => setHoveredPointIdx(idx)}
                  >
                    <rect
                      x={62 + slotWidth * idx}
                      y={chartTopPad}
                      width={slotWidth}
                      height={usableHeight}
                      fill={
                        isHovered
                          ? resolvedTheme === 'dark'
                            ? 'rgba(99,102,241,0.10)'
                            : 'rgba(67,56,202,0.06)'
                          : 'transparent'
                      }
                      rx="6"
                    />
                    <rect
                      x={centerX - barW - 2}
                      y={baseY - incH}
                      width={barW}
                      height={incH}
                      rx="4"
                      fill={incomeBarColor}
                      opacity={hoveredPointIdx !== null && !isHovered ? 0.45 : 1}
                    />
                    <rect
                      x={centerX + 2}
                      y={baseY - expH}
                      width={barW}
                      height={expH}
                      rx="4"
                      fill={expenseBarColor}
                      opacity={hoveredPointIdx !== null && !isHovered ? 0.45 : 1}
                    />
                    <text
                      x={centerX}
                      y={chartHeight - 10}
                      textAnchor="middle"
                      fill={isHovered ? expenseBarColor : axisTextColor}
                      fontWeight={isHovered ? 700 : 500}
                      fontSize="10"
                    >
                      {xLabel}
                    </text>
                  </g>
                );
              })}

              {/* Net Savings Trend Line Overlay */}
              {netLinePath && (
                <path
                  d={netLinePath}
                  fill="none"
                  stroke={netLineColor}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pointerEvents="none"
                />
              )}

              {trendPoints.map((pt, idx) => {
                const slotWidth = (550 - 62) / Math.max(1, trendPoints.length);
                const cx = 62 + slotWidth * idx + slotWidth / 2;
                const baseY = chartTopPad + usableHeight;
                const cy = baseY - (Math.max(0, pt.netPaise) / maxTrendVal) * usableHeight;
                return (
                  <circle
                    key={`dot-${pt.monthKey}`}
                    cx={cx}
                    cy={cy}
                    r={hoveredPointIdx === idx ? 5 : 3.5}
                    fill={netLineColor}
                    stroke={resolvedTheme === 'dark' ? '#111623' : '#FFFFFF'}
                    strokeWidth="2"
                    pointerEvents="none"
                  />
                );
              })}
            </svg>
          </div>
        </section>
      </div>

      {/* CHART 3: Top Spending Categories Velocity Bars vs Monthly Budget Cap + Health Score 50/30/20 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {t('topCategoriesTitle')} · Velocity vs Budget Cap
            </h2>
            <span className="text-xs text-[#64748B]">Click to inspect</span>
          </div>

          <ul className="space-y-3">
            {displayCategories.map((item) => {
              const catBudgetEv = budgetsSummary.categories[item.category];
              const capPaise = catBudgetEv?.availableBudgetPaise ?? null;
              const pctUsed =
                capPaise && capPaise > 0
                  ? Math.round((item.amountPaise / capPaise) * 100)
                  : Math.round(item.sharePercent);
              const barColor =
                catBudgetEv?.status === 'exceeded'
                  ? '#BE123C'
                  : catBudgetEv?.status === 'warning'
                    ? '#B45309'
                    : CATEGORY_COLORS[item.category] ?? '#6366F1';

              return (
                <li key={item.category}>
                  <button
                    type="button"
                    onClick={() => navigateToTransactionsFiltered(item.category)}
                    className="w-full text-left p-2.5 -mx-2 rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-[#171F30] transition-colors space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: CATEGORY_COLORS[item.category] ?? '#6366F1' }}
                        />
                        <span>{translateCategory(lang, item.category)}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#64748B]" />
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                        {formatINR(item.amountPaise, { lang, showDecimals: 'never' })}
                        {capPaise ? (
                          <span className="text-xs font-normal text-[#64748B]">
                            {' '}
                            / {formatINR(capPaise, { lang, showDecimals: 'never' })}
                          </span>
                        ) : null}
                      </span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-[#F2F1EC] dark:bg-[#171F30] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, Math.max(item.amountPaise > 0 ? 4 : 0, pctUsed))}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
                      <span>
                        {capPaise ? `${pctUsed}% of cap` : `${Math.round(item.sharePercent)}% share`}
                      </span>
                      <span
                        className={
                          item.changePercent !== null && item.changePercent > 0
                            ? 'text-[#BE123C] dark:text-[#FB7185]'
                            : item.changePercent !== null && item.changePercent < 0
                              ? 'text-[#047857] dark:text-[#34D399]'
                              : ''
                        }
                      >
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
        </section>

        {/* Financial Health Score + 50/30/20 Breakdown + Insights */}
        <div className="lg:col-span-5 space-y-5">
          <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <HeartPulse className="w-4 h-4 shrink-0 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {t('healthScoreTitle')}
                </h2>
              </div>
              <span className="shrink-0 whitespace-nowrap font-mono text-sm font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                {healthSummary.score}/100 · {healthSummary.grade}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] p-3">
                <div className="text-[11px] text-[#64748B]">Needs (50%)</div>
                <div className="mt-1 font-mono text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {healthSummary.fiftyThirtyTwenty.needsPct}%
                </div>
              </div>
              <div className="rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] p-3">
                <div className="text-[11px] text-[#64748B]">Wants (30%)</div>
                <div className="mt-1 font-mono text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {healthSummary.fiftyThirtyTwenty.wantsPct}%
                </div>
              </div>
              <div className="rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] p-3">
                <div className="text-[11px] text-[#64748B]">Savings (20%)</div>
                <div className="mt-1 font-mono text-base font-bold text-[#047857] dark:text-[#34D399]">
                  {healthSummary.fiftyThirtyTwenty.savingsPct}%
                </div>
              </div>
            </div>

            <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              {healthSummary.tip}
            </p>
          </section>

          <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 flex items-start gap-3">
            <Lightbulb
              className="w-5 h-5 shrink-0 mt-0.5 text-[#4338CA] dark:text-[#818CF8]"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                {t('insightTitle')}
              </h2>
              <p className="mt-1 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] leading-relaxed">
                {insightText}
              </p>
            </div>
          </section>

          {analytics.anomalies.length > 0 && (
            <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-amber-300/80 dark:border-amber-700/50 p-5 flex items-start gap-3">
              <AlertTriangle
                className="w-5 h-5 shrink-0 mt-0.5 text-[#B45309] dark:text-[#FBBF24]"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
                  Spending Pace Anomaly
                </h2>
                <p className="mt-1 text-sm leading-snug text-[#0F172A] dark:text-[#F8FAFC]">
                  <strong>{translateCategory(lang, analytics.anomalies[0].category)}</strong> is{' '}
                  <span className="font-mono font-semibold text-[#B45309] dark:text-[#FBBF24]">
                    +{analytics.anomalies[0].deviationPercent}%
                  </span>{' '}
                  above historical average (
                  <span className="font-mono tabular-nums monetary-value">
                    {formatINR(analytics.anomalies[0].baselineAvgPaise, { lang })}
                  </span>
                  ).
                </p>
                <button
                  type="button"
                  onClick={() => navigateToTransactionsFiltered(analytics.anomalies[0].category)}
                  className="mt-2 text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Inspect transactions</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
