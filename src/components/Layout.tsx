import React, { useState } from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  Repeat,
  PieChart,
  BarChart3,
  CalendarDays,
  Settings,
  Plus,
  MoreHorizontal,
  X,
  AlertTriangle,
  Download,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import type { NavScreen } from '../domain/types';
import { formatDisplayDate } from '../domain/dates';
import { downloadTextFile } from '../utils/download';

interface NavItemConfig {
  id: NavScreen;
  labelKey:
    | 'navOverview'
    | 'navTransactions'
    | 'navSubscriptions'
    | 'navBudgets'
    | 'navAnalytics'
    | 'navCalendar'
    | 'navSettings';
  icon: React.ComponentType<{ className?: string }>;
}

const ALL_NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', labelKey: 'navOverview', icon: LayoutDashboard },
  { id: 'transactions', labelKey: 'navTransactions', icon: ArrowLeftRight },
  { id: 'subscriptions', labelKey: 'navSubscriptions', icon: Repeat },
  { id: 'budgets', labelKey: 'navBudgets', icon: PieChart },
  { id: 'analytics', labelKey: 'navAnalytics', icon: BarChart3 },
  { id: 'calendar', labelKey: 'navCalendar', icon: CalendarDays },
  { id: 'settings', labelKey: 'navSettings', icon: Settings },
];

const MOBILE_PRIMARY_NAV: NavScreen[] = [
  'overview',
  'transactions',
  'subscriptions',
  'budgets',
];

const MOBILE_MORE_NAV: NavScreen[] = ['analytics', 'calendar', 'settings'];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeScreen,
    setActiveScreen,
    openQuickAdd,
    today,
    isSimulatedDate,
    state,
    storageAlert,
    dismissStorageAlert,
    resetCorruptStorageWithDemo,
    upcomingRenewals,
    budgetsSummary,
    t,
  } = useApp();

  const [moreOpen, setMoreOpen] = useState(false);
  const lang = state.preferences.language;

  const isMoreActive = MOBILE_MORE_NAV.includes(activeScreen);

  const handleDownloadCorruptRaw = () => {
    if (!storageAlert?.rawCorruptData) return;
    downloadTextFile(
      `pace-corrupt-backup-${today}.txt`,
      storageAlert.rawCorruptData,
      'text/plain;charset=utf-8'
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0D0F12] text-[#10141B] dark:text-[#F3F5F8] flex">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-[#12151B] border-r border-[#E4E7EC] dark:border-[#222731] z-30"
      >
        <div className="px-6 h-16 flex items-center justify-between border-b border-[#E4E7EC] dark:border-[#222731]">
          <button
            type="button"
            onClick={() => setActiveScreen('overview')}
            className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                width="28"
                height="28"
                rx="7"
                className="fill-[#0A875D] dark:fill-[#2EE6A6]"
              />
              <path
                d="M7.5 18.5L12.5 13.5L15.5 16.5L20.5 9.5"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-white dark:stroke-[#062017]"
              />
              <path
                d="M16.5 9.5H20.5V13.5"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-white dark:stroke-[#062017]"
              />
            </svg>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#10141B] dark:text-[#F3F5F8]">
              PACE
            </span>
          </button>
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={() => openQuickAdd(null)}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] font-semibold text-sm flex items-center justify-between transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-2">
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('addTransaction')}</span>
            </span>
            <kbd className="text-[11px] font-mono opacity-80 px-1.5 py-0.5 rounded bg-black/15 dark:bg-black/15">
              N
            </kbd>
          </button>
        </div>

        <nav className="flex-1 px-3 py-1 space-y-1 overflow-y-auto" aria-label="Main menu">
          {ALL_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            const countHint =
              item.id === 'subscriptions' && upcomingRenewals.length > 0
                ? upcomingRenewals.length
                : item.id === 'budgets' && budgetsSummary.alerts.length > 0
                  ? budgetsSummary.alerts.length
                  : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveScreen(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center justify-between text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#E7F7F0] dark:bg-[#1B2A25] text-[#086A49] dark:text-[#2EE6A6] font-semibold'
                    : 'text-[#4B5563] dark:text-[#9AA3B2] hover:bg-[#EEF1F5] dark:hover:bg-[#1A1E26] hover:text-[#10141B] dark:hover:text-[#F3F5F8]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t(item.labelKey)}</span>
                </span>
                {countHint !== null && (
                  <span className="font-mono text-xs tabular-nums text-amber-700 dark:text-amber-400 font-semibold">
                    {countHint}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E4E7EC] dark:border-[#222731]">
          <button
            type="button"
            onClick={() => setActiveScreen('settings')}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#EEF1F5] dark:hover:bg-[#1A1E26] transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#6B7280] dark:text-[#848E9F] flex items-center justify-between gap-2">
              <span>{isSimulatedDate ? t('simulatedDateBadge') : t('todayLabel')}</span>
              <span className="font-mono text-[11px]">IST</span>
            </div>
            <div className="mt-0.5 text-sm font-mono font-medium text-[#10141B] dark:text-[#F3F5F8] tabular-nums">
              {formatDisplayDate(today, lang, 'medium')}
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Compact Mobile Top Header (52px high -> with 64px bottom nav stays strictly under 15% of 844px) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 flex items-center justify-between gap-3 bg-white/90 dark:bg-[#12151B]/90 backdrop-blur-md border-b border-[#E4E7EC] dark:border-[#222731]">
          <button
            type="button"
            onClick={() => setActiveScreen('overview')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
            >
              <rect
                width="28"
                height="28"
                rx="7"
                className="fill-[#0A875D] dark:fill-[#2EE6A6]"
              />
              <path
                d="M7.5 18.5L12.5 13.5L15.5 16.5L20.5 9.5"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-white dark:stroke-[#062017]"
              />
              <path
                d="M16.5 9.5H20.5V13.5"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-white dark:stroke-[#062017]"
              />
            </svg>
            <span className="font-display text-base font-extrabold tracking-tight">
              PACE
            </span>
          </button>

          <span className="text-xs font-mono text-[#6B7280] dark:text-[#9AA3B2] truncate">
            {formatDisplayDate(today, lang, 'short')}
          </span>

          <button
            type="button"
            onClick={() => openQuickAdd(null)}
            aria-label={t('addTransaction')}
            className="min-w-[44px] min-h-[40px] px-3 rounded-lg bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t('addTransaction').split(' ')[0]}</span>
          </button>
        </header>

        {/* Storage Error / Recovery Banner (Corrupt, Blocked, Quota) */}
        {storageAlert && (
          <div
            role="alert"
            className="mx-4 lg:mx-8 mt-4 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-rose-900 dark:text-rose-200"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <div>
                  <h2 className="text-sm font-semibold">
                    {storageAlert.kind === 'corrupt'
                      ? t('storageCorruptTitle')
                      : storageAlert.kind === 'quota'
                        ? t('storageQuotaTitle')
                        : t('storageBlockedTitle')}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed opacity-90">
                    {storageAlert.message}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {storageAlert.rawCorruptData && (
                  <button
                    type="button"
                    onClick={handleDownloadCorruptRaw}
                    className="px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium border border-rose-300 dark:border-rose-700 hover:bg-rose-100 dark:hover:bg-rose-900/50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t('downloadRawBackup')}</span>
                  </button>
                )}
                {storageAlert.kind === 'corrupt' && (
                  <button
                    type="button"
                    onClick={resetCorruptStorageWithDemo}
                    className="px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t('resetStorageStartFresh')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={dismissStorageAlert}
                  className="px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium hover:bg-rose-100 dark:hover:bg-rose-900/50 cursor-pointer whitespace-nowrap"
                >
                  {t('dismissWarning')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Viewport Container */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-8 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (64px height) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#12151B]/95 backdrop-blur-md border-t border-[#E4E7EC] dark:border-[#222731] grid grid-cols-5 items-center px-1"
      >
        {MOBILE_PRIMARY_NAV.map((screenId) => {
          const item = ALL_NAV_ITEMS.find((x) => x.id === screenId)!;
          const Icon = item.icon;
          const active = activeScreen === screenId;
          return (
            <button
              key={screenId}
              type="button"
              onClick={() => {
                setMoreOpen(false);
                setActiveScreen(screenId);
              }}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 px-1 rounded-lg transition-colors cursor-pointer ${
                active
                  ? 'text-[#0A875D] dark:text-[#2EE6A6] font-semibold'
                  : 'text-[#6B7280] dark:text-[#848E9F]'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[10px] leading-none truncate max-w-full">
                {t(item.labelKey)}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-1 px-1 rounded-lg transition-colors cursor-pointer ${
            isMoreActive || moreOpen
              ? 'text-[#0A875D] dark:text-[#2EE6A6] font-semibold'
              : 'text-[#6B7280] dark:text-[#848E9F]'
          }`}
        >
          <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] leading-none truncate max-w-full">
            {t('navMore')}
          </span>
        </button>
      </nav>

      {/* Mobile "More" Drawer Sheet */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white dark:bg-[#15181E] border-t border-[#E4E7EC] dark:border-[#252A34] p-5 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="font-display font-semibold text-base">
                {t('navMore')}
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label={t('close')}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9AA3B2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1.5">
              {MOBILE_MORE_NAV.map((screenId) => {
                const item = ALL_NAV_ITEMS.find((x) => x.id === screenId)!;
                const Icon = item.icon;
                const active = activeScreen === screenId;
                return (
                  <button
                    key={screenId}
                    type="button"
                    onClick={() => {
                      setActiveScreen(screenId);
                      setMoreOpen(false);
                    }}
                    className={`w-full min-h-[48px] px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-[#E7F7F0] dark:bg-[#1B2A25] text-[#086A49] dark:text-[#2EE6A6] font-semibold'
                        : 'text-[#10141B] dark:text-[#F3F5F8] hover:bg-[#EEF1F5] dark:hover:bg-[#1E232D]'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t(item.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
