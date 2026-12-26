import React from 'react';
import { Lightbulb } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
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

export const AnalyticsScreen: React.FC = () => {
  const { state, analytics, resolvedTheme, t } = useApp();
  const lang = state.preferences.language;

  const insightText = formatFinancialInsight(analytics.insight, lang);

  // Compute chart scaling for Income vs Expense grouped bar chart
  const maxTrendVal = Math.max(
    100_000,
    ...analytics.monthlyTrend.map((m) => Math.max(m.incomePaise, m.expensePaise))
  );

  const chartHeight = 200;
  const chartTopPad = 16;
  const chartBottomPad = 28;
  const usableHeight = chartHeight - chartTopPad - chartBottomPad;

  const incomeBarColor = resolvedTheme === 'dark' ? '#2EE6A6' : '#0A875D';
  const expenseBarColor = resolvedTheme === 'dark' ? '#64748B' : '#94A3B8';
  const gridStroke = resolvedTheme === 'dark' ? '#252A34' : '#E4E7EC';
  const axisTextColor = resolvedTheme === 'dark' ? '#848E9F' : '#6B7280';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          {t('analyticsTitle')}
        </h1>
        <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
          {t('analyticsSubtitle')} · {formatMonthLabel(analytics.monthKey, lang)}
        </p>
      </div>

      {/* Insight Banner */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 flex items-start gap-3.5">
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

      {/* Top 4 KPI Summary Strip */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">{t('totalIncome')}</div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums text-[#0A875D] dark:text-[#2EE6A6]">
            {formatINR(analytics.totalIncomePaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">{t('totalExpenses')}</div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums">
            {formatINR(analytics.totalExpensePaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">{t('netSavings')}</div>
          <div
            className={`mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums ${
              analytics.netSavingsPaise < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-[#0A875D] dark:text-[#2EE6A6]'
            }`}
          >
            {formatINR(analytics.netSavingsPaise, { lang, showSign: true })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">{t('savingsRate')}</div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums">
            {analytics.savingsRatePercent !== null ? `${analytics.savingsRatePercent}%` : '—'}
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
              {analytics.monthlyTrend.map((point, idx) => {
                const slotWidth = (550 - 62) / analytics.monthlyTrend.length;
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
                      fontSize="11"
                    >
                      {formatShortMonthOnly(point.monthKey, lang)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Top Categories */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 sm:p-6">
          <h2 className="text-base font-semibold mb-4">{t('topCategoriesTitle')}</h2>
          {analytics.topCategories.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#6B7280] dark:text-[#848E9F]">
              {t('noTransactionsYet')}
            </p>
          ) : (
            <ul className="space-y-4">
              {analytics.topCategories.map((item) => {
                const color = CATEGORY_COLORS[item.category] ?? '#2EE6A6';
                return (
                  <li key={item.category} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium">
                        {translateCategory(lang, item.category)}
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
                          ? t('noPrevMonthData')
                          : `${item.changePercent > 0 ? '+' : ''}${item.changePercent}% ${t('vsLastMonth')}`}
                      </span>
                    </div>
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
              {analytics.categoryBreakdown.map((item) => (
                <tr key={item.category}>
                  <td className="py-3 pr-4 font-sans font-medium">
                    {translateCategory(lang, item.category)}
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
