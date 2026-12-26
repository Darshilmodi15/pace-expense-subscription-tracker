import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Compass,
  Gauge,
  Globe,
  Moon,
  Play,
  ShieldCheck,
  Sun,
  TrendingUp,
  User,
  Wallet,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PaceLogo } from './PaceLogo';
import { formatINR } from '../domain/money';
import { calculateSafeToSpend } from '../domain/budgets';
import { calculateMonthEndForecast } from '../domain/forecast';
import { calculateBusinessSummary } from '../domain/business';
import { getUpcomingOrOverdueRenewals } from '../domain/subscriptions';
import { calculateAnalytics } from '../domain/analytics';
import type { LanguageCode } from '../domain/types';

interface LandingPageProps {
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onOpenLegal: (doc: 'privacy' | 'terms' | 'security') => void;
}

const LANG_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हि' },
  { code: 'gu', label: 'ગુ' },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth, onOpenLegal }) => {
  const {
    state,
    today,
    resolvedTheme,
    setTheme,
    setLanguage,
    enterWorkspace,
    startTour,
    applyScenarioPreset,
    t,
  } = useApp();

  const [previewMode, setPreviewMode] = useState<'personal' | 'business'>('personal');
  const lang = state.preferences.language;

  // Strictly isolated Personal & Business live preview computations (zero cross-workspace leakage!)
  const personalPreview = useMemo(() => {
    const personalTxs = state.transactions.filter(
      (tx) => (tx.workspace ?? 'personal') === 'personal'
    );
    const safe = calculateSafeToSpend(
      personalTxs,
      state.subscriptions,
      state.budgets,
      today,
      today
    );
    const forecast = calculateMonthEndForecast(
      personalTxs,
      state.subscriptions,
      state.budgets,
      today
    );
    const renewals = getUpcomingOrOverdueRenewals(
      state.subscriptions,
      today,
      personalTxs
    );
    const usedPct =
      safe.availableBudgetPaise && safe.availableBudgetPaise > 0
        ? Math.min(100, Math.round((safe.spentThisMonthPaise / safe.availableBudgetPaise) * 100))
        : 0;

    return { safe, forecast, renewals, usedPct };
  }, [state.transactions, state.subscriptions, state.budgets, today]);

  const businessPreview = useMemo(() => {
    const bizTxs = state.transactions.filter((tx) => tx.workspace === 'business');
    const summary = calculateBusinessSummary(state.business, today);
    const analytics = calculateAnalytics(bizTxs, today, 6, today);
    const forecast = calculateMonthEndForecast(bizTxs, [], state.business.budgets, today);
    return { summary, analytics, forecast };
  }, [state.transactions, state.business, today]);

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (Math.min(100, personalPreview.usedPct) / 100) * ringCircumference;

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#090C14] text-[#0F172A] dark:text-[#F8FAFC] transition-colors">
      {/* Sticky Dual-Theme Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6E4DD] dark:border-[#1E293B] bg-[#F8F7F4]/92 dark:bg-[#090C14]/92 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 shrink-0">
            <PaceLogo size="md" />
            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
              <a
                href="#features"
                className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap"
              >
                {t('landingNavFeatures')}
              </a>
              <a
                href="#how-it-works"
                className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap"
              >
                {t('landingNavHowItWorks')}
              </a>
              <a
                href="#business-controls"
                className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap"
              >
                {t('landingNavBusiness')}
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Instant Language Switcher */}
            <div
              className="hidden sm:inline-flex items-center rounded-lg border border-[#E6E4DD] dark:border-[#1E293B] bg-white dark:bg-[#111623] p-0.5"
              role="group"
              aria-label={t('languageLabel')}
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLanguage(opt.code)}
                  className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    lang === opt.code
                      ? 'bg-[#EEF2FF] dark:bg-[#6366F1]/20 text-[#3730A3] dark:text-[#A5B4FC]'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Instant Light / Dark Theme Switcher */}
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] rounded-lg border border-[#E6E4DD] dark:border-[#1E293B] bg-white dark:bg-[#111623] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:border-[#CBD5E1] dark:hover:border-[#334155] transition-colors cursor-pointer whitespace-nowrap"
            >
              {resolvedTheme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#FBBF24]" />
                  <span className="hidden md:inline">{t('themeLight')}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#4338CA]" />
                  <span className="hidden md:inline">{t('themeDark')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => startTour(false)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-[#E6E4DD] dark:border-[#232F46] bg-white dark:bg-[#111623] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5 text-[#4338CA] dark:text-[#818CF8]" />
              {t('landingStartTour')}
            </button>

            <button
              type="button"
              onClick={() => enterWorkspace('personal', 'overview')}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 min-h-[38px] rounded-lg bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{t('landingLaunchApp')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <p className="text-xs sm:text-sm font-medium text-[#4338CA] dark:text-[#A5B4FC]">
              100% Local-First · INR Integer Paise · EN / हिन्दी / ગુજરાતી
            </p>
            <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.08] text-[#0F172A] dark:text-[#F8FAFC]">
              {t('landingHeroHeadline')}
            </h1>
            <p className="text-base sm:text-lg text-[#475569] dark:text-[#94A3B8] max-w-2xl mx-auto leading-relaxed">
              {t('landingHeroSubhead')}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => enterWorkspace('personal', 'overview')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
              >
                <span>{t('landingHeroPrimaryCta')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => startTour(false)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl border border-[#CBD5E1] dark:border-[#232F46] bg-white dark:bg-[#111623] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] text-sm font-semibold transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" />
                <span>{t('landingHeroSecondaryCta')}</span>
              </button>
            </div>

            {/* Instant Sandbox Scenario Bar */}
            <div className="pt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mr-1">
                {t('landingScenarioLabel')}
              </span>
              {(
                [
                  { id: 'healthy', label: t('scenarioHealthy') },
                  { id: 'overspend', label: t('scenarioOverspend') },
                  { id: 'renewal_storm', label: t('scenarioRenewalStorm') },
                  { id: 'business_approvals', label: t('scenarioBusinessApprovals') },
                ] as const
              ).map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => applyScenarioPreset(sc.id, true)}
                  className="px-3 py-1.5 min-h-[36px] rounded-lg border border-[#E6E4DD] dark:border-[#1E293B] bg-white dark:bg-[#111623] hover:border-[#4338CA] dark:hover:border-[#6366F1] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#4338CA] dark:hover:text-[#A5B4FC] transition-colors cursor-pointer"
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Interactive 3-Column Preview Window (Strictly Workspace-Isolated) */}
          <div className="mt-10 lg:mt-14 pace-card rounded-2xl overflow-hidden">
            {/* Preview Window Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#E6E4DD] dark:border-[#1E293B] bg-[#F2F1EC]/70 dark:bg-[#171F30]/80">
              <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Live Workspace Preview
                </span>
                <span>·</span>
                <span className="font-mono">{today} (IST)</span>
              </div>

              <div
                className="inline-flex items-center p-1 rounded-lg bg-[#E6E4DD]/70 dark:bg-[#090C14]"
                role="tablist"
                aria-label="Workspace preview mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === 'personal'}
                  onClick={() => setPreviewMode('personal')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    previewMode === 'personal'
                      ? 'bg-white dark:bg-[#111623] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  {t('personalWorkspace')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === 'business'}
                  onClick={() => setPreviewMode('business')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    previewMode === 'business'
                      ? 'bg-white dark:bg-[#111623] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  {t('businessWorkspace')}
                </button>
              </div>
            </div>

            {/* Preview Content Grid */}
            {previewMode === 'personal' ? (
              <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Col 1: Safe-to-Spend SVG Ring Gauge */}
                <div className="lg:col-span-4 flex flex-col justify-between p-5 rounded-xl bg-[#F8F7F4] dark:bg-[#090C14] border border-[#E6E4DD] dark:border-[#1E293B]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                      {t('safeToSpendTitle')}
                    </span>
                    <span className="text-xs font-mono text-[#047857] dark:text-[#34D399]">
                      {t('daysLeftLabel', { days: personalPreview.safe.daysLeftIncludingToday })}
                    </span>
                  </div>

                  <div className="my-5 flex items-center gap-5">
                    <div className="relative w-28 h-28 shrink-0">
                      <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
                        <circle
                          cx="56"
                          cy="56"
                          r={ringRadius}
                          fill="none"
                          stroke="currentColor"
                          className="text-[#E6E4DD] dark:text-[#1E293B]"
                          strokeWidth="10"
                        />
                        <circle
                          cx="56"
                          cy="56"
                          r={ringRadius}
                          fill="none"
                          stroke={
                            personalPreview.usedPct >= 100
                              ? '#BE123C'
                              : personalPreview.usedPct >= 80
                                ? '#B45309'
                                : '#4338CA'
                          }
                          strokeWidth="10"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringOffset}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-mono text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {personalPreview.usedPct}%
                        </span>
                        <span className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">used</span>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="font-mono text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {personalPreview.safe.dailyPaise !== null
                          ? formatINR(personalPreview.safe.dailyPaise, {
                              showDecimals: 'never',
                              lang,
                            })
                          : '—'}
                      </div>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                        {t('perDayRemaining')} · Cautious{' '}
                        <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {personalPreview.safe.cautiousDailyPaise !== null
                            ? formatINR(personalPreview.safe.cautiousDailyPaise, {
                                showDecimals: 'never',
                                lang,
                              })
                            : '—'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B] text-xs">
                    <div>
                      <span className="text-[#64748B] dark:text-[#94A3B8] block">
                        {t('availableBudgetLabel')}
                      </span>
                      <span className="font-mono font-semibold">
                        {personalPreview.safe.availableBudgetPaise !== null
                          ? formatINR(personalPreview.safe.availableBudgetPaise, {
                              showDecimals: 'never',
                              lang,
                            })
                          : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] dark:text-[#94A3B8] block">
                        {t('spentThisMonthLabel')}
                      </span>
                      <span className="font-mono font-semibold">
                        {formatINR(personalPreview.safe.spentThisMonthPaise, {
                          showDecimals: 'never',
                          lang,
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Col 2: Month-End Forecast Trajectory */}
                <div className="lg:col-span-4 flex flex-col justify-between p-5 rounded-xl bg-[#F8F7F4] dark:bg-[#090C14] border border-[#E6E4DD] dark:border-[#1E293B]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                      {t('forecastTitle')}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        personalPreview.forecast.isEarlyOverspendWarning
                          ? 'text-[#BE123C] dark:text-[#FB7185]'
                          : 'text-[#047857] dark:text-[#34D399]'
                      }`}
                    >
                      {personalPreview.forecast.isEarlyOverspendWarning
                        ? t('earlyOverspendWarning')
                        : t('onTrackLabel')}
                    </span>
                  </div>

                  <div className="my-4">
                    <div className="font-mono text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {formatINR(personalPreview.forecast.projectedTotalPaise, {
                        showDecimals: 'never',
                        lang,
                      })}
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                      Projected end-of-month total (Day {personalPreview.forecast.dayOfMonth} of{' '}
                      {personalPreview.forecast.daysInMonth})
                    </p>
                  </div>

                  {/* Clean SVG Trajectory Curve */}
                  <svg viewBox="0 0 240 68" className="w-full h-16 overflow-visible" aria-hidden="true">
                    {/* Budget ceiling line */}
                    <line
                      x1="0"
                      y1="22"
                      x2="240"
                      y2="22"
                      stroke="#B45309"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                    {/* Actual cumulative spend path */}
                    <path
                      d="M0 62 C 35 54, 70 44, 120 32"
                      fill="none"
                      stroke="#4338CA"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    {/* Projected dotted path */}
                    <path
                      d={
                        personalPreview.forecast.isEarlyOverspendWarning
                          ? 'M120 32 C 165 22, 200 14, 240 8'
                          : 'M120 32 C 165 28, 200 26, 240 24'
                      }
                      fill="none"
                      stroke="#0EA5E9"
                      strokeWidth="2.4"
                      strokeDasharray="5 4"
                      strokeLinecap="round"
                    />
                    <circle cx="120" cy="32" r="4" fill="#4338CA" />
                  </svg>

                  <div className="flex items-center justify-between pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B] text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <span>Actual + Pace + Unpaid Renewals</span>
                    <button
                      type="button"
                      onClick={() => enterWorkspace('personal', 'overview')}
                      className="font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
                    >
                      Inspect →
                    </button>
                  </div>
                </div>

                {/* Col 3: 7-Day Renewal Radar */}
                <div className="lg:col-span-4 flex flex-col justify-between p-5 rounded-xl bg-[#F8F7F4] dark:bg-[#090C14] border border-[#E6E4DD] dark:border-[#1E293B]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                      {t('upcomingRenewalsTitle')}
                    </span>
                    <span className="text-xs font-mono text-[#B45309] dark:text-[#FBBF24]">
                      {personalPreview.renewals.length} alerts
                    </span>
                  </div>

                  <div className="my-4 space-y-2.5">
                    {personalPreview.renewals.slice(0, 3).map(({ subscription, info }) => (
                      <div
                        key={subscription.id}
                        className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-[#E6E4DD] dark:border-[#1E293B]"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{subscription.name}</p>
                          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                            {info.urgency === 'overdue'
                              ? t('overdueByDays', { days: Math.abs(info.daysUntil ?? 0) })
                              : info.daysUntil === 0
                                ? t('dueToday')
                                : t('dueInDays', { days: info.daysUntil ?? 0 })}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-semibold shrink-0">
                          {formatINR(subscription.amountPaise, { showDecimals: 'never', lang })}
                        </span>
                      </div>
                    ))}
                    {personalPreview.renewals.length === 0 && (
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-4">
                        {t('noUpcomingRenewals')}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B] text-xs">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">
                      Zero double-pay protection
                    </span>
                    <button
                      type="button"
                      onClick={() => enterWorkspace('personal', 'subscriptions')}
                      className="font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
                    >
                      Manage →
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Strictly Isolated Business Preview */
              <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="p-5 rounded-xl bg-[#F8F7F4] dark:bg-[#090C14] border border-[#E6E4DD] dark:border-[#1E293B] space-y-2">
                  <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    {state.business.organizationName} · Operating Cash Flow
                  </span>
                  <div className="font-mono text-3xl font-bold text-[#047857] dark:text-[#34D399]">
                    {formatINR(businessPreview.analytics.totalIncomePaise, {
                      showDecimals: 'never',
                      lang,
                    })}
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Monthly business revenue · Expenses{' '}
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {formatINR(businessPreview.analytics.totalExpensePaise, {
                        showDecimals: 'never',
                        lang,
                      })}
                    </span>
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-[#F8F7F4] dark:bg-[#090C14] border border-[#E6E4DD] dark:border-[#1E293B] space-y-2">
                  <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    Pending Expense Approvals (RBAC)
                  </span>
                  <div className="font-mono text-3xl font-bold text-[#B45309] dark:text-[#FBBF24]">
                    {businessPreview.summary.pendingApprovalCount}
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Separation of duties blocks self-approval and logs every decision.
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-[#F8F7F4] dark:bg-[#090C14] border border-[#E6E4DD] dark:border-[#1E293B] space-y-2">
                  <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    Open Receivables & Payables
                  </span>
                  <div className="font-mono text-3xl font-bold text-[#4338CA] dark:text-[#818CF8]">
                    {formatINR(businessPreview.summary.totalReceivablesOpenPaise, {
                      showDecimals: 'never',
                      lang,
                    })}
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">
                      {businessPreview.summary.overdueInvoiceCount} overdue invoice
                    </span>
                    <button
                      type="button"
                      onClick={() => enterWorkspace('business', 'business_overview')}
                      className="font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
                    >
                      Open Business →
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Core Differentiating Features Section */}
        <section
          id="features"
          className="border-t border-[#E6E4DD] dark:border-[#1E293B] bg-white/70 dark:bg-[#111623]/60 py-14 lg:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Engineered for proactive financial control
              </h2>
              <p className="text-sm sm:text-base text-[#475569] dark:text-[#94A3B8] mt-2">
                Every calculation runs deterministically in integer paise — never rounding rupees, never double-counting renewals.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: Gauge,
                  title: 'Safe-to-Spend & Affordability',
                  body: 'Daily remaining allowance plus Cautious mode reserving unpaid renewals, and an instant "Can I Afford This?" simulator.',
                },
                {
                  icon: TrendingUp,
                  title: 'Dynamic Carry-Over Engine',
                  body: 'Unused monthly room rolls forward automatically; overspending trims next month. Editing past rows recalculates every later month.',
                },
                {
                  icon: CalendarClock,
                  title: '7-Day Renewal Radar & .ics',
                  body: 'Preserves billing days (Jan 31 → Feb 28 → Mar 31), flags overdue renewals, blocks duplicate payments, and exports calendar alerts.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Team RBAC & Audit Trail',
                  body: 'Switch to Business Workspace for role-based expense approvals, separation of duties, AR/AP invoices, and PDF financial statements.',
                },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="pace-card rounded-2xl p-6 flex flex-col justify-between space-y-4"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] dark:bg-[#6366F1]/15 text-[#4338CA] dark:text-[#A5B4FC] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold">{feat.title}</h3>
                      <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1.5 leading-relaxed">
                        {feat.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works & Business Controls */}
        <section
          id="how-it-works"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20"
        >
          <div
            id="business-controls"
            className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch"
          >
            <div className="pace-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
                  <Wallet className="w-4 h-4" />
                  Personal Financial Command Center
                </div>
                <h3 className="font-display text-2xl font-bold">
                  See tomorrow&apos;s balance before today&apos;s swipe.
                </h3>
                <ul className="space-y-2.5 text-sm text-[#475569] dark:text-[#94A3B8]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-[#34D399] mt-0.5 shrink-0" />
                    <span>Natural-language Quick-Add (&ldquo;450 lunch swiggy yesterday&rdquo;) with Indian merchant auto-categorization.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-[#34D399] mt-0.5 shrink-0" />
                    <span>Date Time-Travel popover to test mid-month, month-end, or renewal-day math live in 2 clicks.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-[#34D399] mt-0.5 shrink-0" />
                    <span>Zero backend, zero tracking — versioned localStorage with corruption guard and JSON/CSV export.</span>
                  </li>
                </ul>
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => enterWorkspace('personal', 'overview')}
                  className="px-4 py-2.5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Open Personal Workspace →
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="px-4 py-2.5 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] transition-colors cursor-pointer"
                >
                  Personalize Profile
                </button>
              </div>
            </div>

            <div className="pace-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0EA5E9] dark:text-[#38BDF8]">
                  <Building2 className="w-4 h-4" />
                  Business Finance &amp; Governance
                </div>
                <h3 className="font-display text-2xl font-bold">
                  Clean isolation for founders and finance teams.
                </h3>
                <ul className="space-y-2.5 text-sm text-[#475569] dark:text-[#94A3B8]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-[#34D399] mt-0.5 shrink-0" />
                    <span>Dedicated business ledger, corporate card tracking, GST bills, and AR/AP invoice settlement.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-[#34D399] mt-0.5 shrink-0" />
                    <span>Role-based approval queue that prevents self-approval and records timestamped IST audit logs.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-[#34D399] mt-0.5 shrink-0" />
                    <span>On-demand multi-page branded PDF financial statements (lazy-loaded for fast startup).</span>
                  </li>
                </ul>
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => enterWorkspace('business', 'business_overview')}
                  className="px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] dark:bg-[#F8FAFC] dark:text-[#0F172A] dark:hover:bg-[#E2E8F0] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Open Business Workspace →
                </button>
                <button
                  type="button"
                  onClick={() => applyScenarioPreset('business_approvals', true)}
                  className="px-4 py-2.5 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] transition-colors cursor-pointer"
                >
                  Try Approval Queue
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-[#E6E4DD] dark:border-[#1E293B] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <div className="flex items-center gap-3">
            <PaceLogo size="sm" />
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" /> EN / हिन्दी / ગુજરાતી
            </span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
            >
              Terms
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('security')}
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
            >
              Local Security
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
