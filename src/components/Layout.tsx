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
  Landmark,
  Target,
  Receipt,
  FileText,
  Building2,
  User,
  CheckSquare,
  Users,
  Search,
  Bell,
  SlidersHorizontal,
  Sun,
  Moon,
  Monitor,
  Globe,
  ExternalLink,
  Upload,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import type { FontSizePreference, LanguageCode, NavScreen, ThemePreference } from '../domain/types';
import { formatDisplayDate } from '../domain/dates';
import { downloadTextFile } from '../utils/download';
import { PaceLogo } from './PaceLogo';
import type { TranslationDictionary } from '../i18n/translations';

interface NavItemConfig {
  id: NavScreen;
  labelKey: keyof TranslationDictionary;
  icon: React.ComponentType<{ className?: string }>;
}

const PERSONAL_NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', labelKey: 'navOverview', icon: LayoutDashboard },
  { id: 'transactions', labelKey: 'navTransactions', icon: ArrowLeftRight },
  { id: 'accounts', labelKey: 'navAccounts', icon: Landmark },
  { id: 'budgets', labelKey: 'navBudgets', icon: PieChart },
  { id: 'subscriptions', labelKey: 'navSubscriptions', icon: Repeat },
  { id: 'bills', labelKey: 'navBills', icon: Receipt },
  { id: 'goals', labelKey: 'navGoals', icon: Target },
  { id: 'analytics', labelKey: 'navAnalytics', icon: BarChart3 },
  { id: 'calendar', labelKey: 'navCalendar', icon: CalendarDays },
  { id: 'reports', labelKey: 'navReports', icon: FileText },
  { id: 'settings', labelKey: 'navSettings', icon: Settings },
];

const BUSINESS_NAV_ITEMS: NavItemConfig[] = [
  { id: 'business_overview', labelKey: 'navBusinessOverview', icon: LayoutDashboard },
  { id: 'transactions', labelKey: 'navTransactions', icon: ArrowLeftRight },
  { id: 'accounts', labelKey: 'navAccounts', icon: Landmark },
  { id: 'business_approvals', labelKey: 'navBusinessApprovals', icon: CheckSquare },
  { id: 'business_invoices', labelKey: 'navBusinessInvoices', icon: FileText },
  { id: 'budgets', labelKey: 'navBudgets', icon: PieChart },
  { id: 'bills', labelKey: 'navBills', icon: Receipt },
  { id: 'reports', labelKey: 'navReports', icon: BarChart3 },
  { id: 'business_team', labelKey: 'navBusinessTeam', icon: Users },
  { id: 'settings', labelKey: 'navSettings', icon: Settings },
];

const PERSONAL_MOBILE_PRIMARY: NavScreen[] = ['overview', 'transactions', 'budgets', 'subscriptions'];
const BUSINESS_MOBILE_PRIMARY: NavScreen[] = [
  'business_overview',
  'transactions',
  'business_approvals',
  'business_invoices',
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeScreen,
    setActiveScreen,
    workspaceMode,
    setWorkspaceMode,
    setAppView,
    openQuickAdd,
    openSearchModal,
    openCsvModal,
    setNotificationsOpen,
    notifications,
    today,
    isSimulatedDate,
    state,
    setTheme,
    setFontSize,
    setLanguage,
    storageAlert,
    dismissStorageAlert,
    resetCorruptStorageWithDemo,
    upcomingRenewals,
    budgetsSummary,
    businessSummary,
    t,
  } = useApp();

  const [moreOpen, setMoreOpen] = useState(false);
  const [quickPrefsOpen, setQuickPrefsOpen] = useState(false);
  const lang = state.preferences.language;

  const navItems = workspaceMode === 'personal' ? PERSONAL_NAV_ITEMS : BUSINESS_NAV_ITEMS;
  const mobilePrimaryIds =
    workspaceMode === 'personal' ? PERSONAL_MOBILE_PRIMARY : BUSINESS_MOBILE_PRIMARY;
  const mobileMoreItems = navItems.filter((item) => !mobilePrimaryIds.includes(item.id));
  const isMoreActive = mobileMoreItems.some((item) => item.id === activeScreen);

  const handleDownloadCorruptRaw = () => {
    if (!storageAlert?.rawCorruptData) return;
    downloadTextFile(
      `pace-corrupt-backup-${today}.txt`,
      storageAlert.rawCorruptData,
      'text/plain;charset=utf-8'
    );
  };

  const getBadgeCount = (id: NavScreen): number | null => {
    if (id === 'subscriptions' && upcomingRenewals.length > 0) return upcomingRenewals.length;
    if (id === 'budgets' && budgetsSummary.alerts.length > 0) return budgetsSummary.alerts.length;
    if (id === 'business_approvals' && businessSummary.pendingApprovalCount > 0) {
      return businessSummary.pendingApprovalCount;
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0D0F12] text-[#10141B] dark:text-[#F3F5F8] flex">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-[#12151B] border-r border-[#E4E7EC] dark:border-[#222731] z-30"
      >
        <div className="px-5 h-16 flex items-center justify-between border-b border-[#E4E7EC] dark:border-[#222731]">
          <button
            type="button"
            onClick={() =>
              setActiveScreen(workspaceMode === 'business' ? 'business_overview' : 'overview')
            }
            className="text-left cursor-pointer whitespace-nowrap shrink-0"
            aria-label="PACE home"
          >
            <PaceLogo size="sm" />
          </button>
          <button
            type="button"
            onClick={() => setAppView('landing')}
            title="View public PACE website"
            aria-label="View public PACE website"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] transition hover:bg-[#EEF1F5] hover:text-[#10141B] dark:text-[#848E9F] dark:hover:bg-[#1C222D] dark:hover:text-[#F3F5F8]"
          >
            <ExternalLink className="h-4 w-4" />
          </button>
        </div>

        {/* Workspace Switcher */}
        <div className="px-4 pt-3.5 pb-2">
          <div
            role="group"
            aria-label="Workspace switcher"
            className="grid grid-cols-2 gap-1 rounded-xl bg-[#F0F2F6] p-1 dark:bg-[#0D1015]"
          >
            <button
              type="button"
              onClick={() => setWorkspaceMode('personal')}
              className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                workspaceMode === 'personal'
                  ? 'bg-white text-[#10141B] shadow-xs dark:bg-[#1B222C] dark:text-[#2EE6A6]'
                  : 'text-[#5C6675] hover:text-[#10141B] dark:text-[#8E99AA] dark:hover:text-[#F3F5F8]'
              }`}
            >
              <User className="h-3.5 w-3.5 shrink-0" />
              <span>Personal</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode('business')}
              className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                workspaceMode === 'business'
                  ? 'bg-white text-[#10141B] shadow-xs dark:bg-[#1B222C] dark:text-[#2EE6A6]'
                  : 'text-[#5C6675] hover:text-[#10141B] dark:text-[#8E99AA] dark:hover:text-[#F3F5F8]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              <span>Business</span>
            </button>
          </div>
          {workspaceMode === 'business' && (
            <div className="mt-2 truncate px-1 text-[11px] font-medium text-[#5C6675] dark:text-[#8E99AA]">
              {state.business.organizationName}
            </div>
          )}
        </div>

        <nav className="flex-1 px-3 py-1 space-y-0.5 overflow-y-auto" aria-label="Main menu">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            const countHint = getBadgeCount(item.id);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveScreen(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center justify-between text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#E7F7F0] dark:bg-[#1B2A25] text-[#086A49] dark:text-[#2EE6A6] font-semibold'
                    : 'text-[#4B5563] dark:text-[#9AA3B2] hover:bg-[#EEF1F5] dark:hover:bg-[#1A1E26] hover:text-[#10141B] dark:hover:text-[#F3F5F8]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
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

        <div className="p-3.5 border-t border-[#E4E7EC] dark:border-[#222731]">
          <button
            type="button"
            onClick={() => setActiveScreen('settings')}
            className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#EEF1F5] dark:hover:bg-[#1A1E26] transition-colors cursor-pointer"
          >
            <div className="text-[11px] text-[#6B7280] dark:text-[#848E9F] flex items-center justify-between gap-2">
              <span>{isSimulatedDate ? t('simulatedDateBadge') : t('todayLabel')}</span>
              <span className="font-mono">Tier: {state.planId.replace('_', ' ')}</span>
            </div>
            <div className="mt-0.5 text-xs font-mono font-medium text-[#10141B] dark:text-[#F3F5F8] tabular-nums">
              {formatDisplayDate(today, lang, 'medium')} · IST
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Persistent Desktop Top Utility Bar */}
        <header className="hidden lg:flex sticky top-0 z-30 h-16 px-8 items-center justify-between gap-4 bg-white/90 dark:bg-[#12151B]/90 backdrop-blur-md border-b border-[#E4E7EC] dark:border-[#222731]">
          <button
            type="button"
            onClick={openSearchModal}
            aria-label="Open global search"
            className="flex h-10 w-80 items-center justify-between gap-3 rounded-xl border border-[#DCE2EA] bg-[#F6F7F9] px-3.5 text-xs text-[#5C6675] transition hover:border-[#0A875D]/50 dark:border-[#252C38] dark:bg-[#0D1015] dark:text-[#8E99AA]"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Search {workspaceMode} records...</span>
            </span>
            <kbd className="font-mono text-[10px] rounded bg-white px-1.5 py-0.5 text-[#5C6675] dark:bg-[#191F29] dark:text-[#9AA5B5]">
              ⌘K
            </kbd>
          </button>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => openQuickAdd(null)}
              className="h-10 px-4 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t('addTransaction')}</span>
              <kbd className="ml-1 font-mono text-[10px] opacity-80">N</kbd>
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label={`Notifications (${notifications.length})`}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE2EA] bg-white text-[#374151] transition hover:bg-[#F3F5F8] dark:border-[#252C38] dark:bg-[#151A22] dark:text-[#CBD5E1] dark:hover:bg-[#1E2530] cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {notifications.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[10px] font-bold text-[#0D0F12]">
                  {notifications.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setQuickPrefsOpen((v) => !v)}
              aria-label="Quick display, language, and export controls"
              aria-expanded={quickPrefsOpen}
              className={`flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                quickPrefsOpen
                  ? 'border-[#0A875D] bg-[#E7F7F0] text-[#086A49] dark:border-[#2EE6A6] dark:bg-[#162721] dark:text-[#2EE6A6]'
                  : 'border-[#DCE2EA] bg-white text-[#10141B] hover:bg-[#F3F5F8] dark:border-[#252C38] dark:bg-[#151A22] dark:text-[#F3F5F8] dark:hover:bg-[#1E2530]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Controls</span>
            </button>

            {quickPrefsOpen && (
              <div
                className="absolute right-0 top-12 z-50 w-80 rounded-2xl border border-[#DCE2EA] bg-white p-4 shadow-2xl dark:border-[#252C38] dark:bg-[#141820] space-y-4"
                role="dialog"
                aria-label="Quick controls"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5C6675] dark:text-[#8E99AA]">
                    Quick Preferences
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuickPrefsOpen(false)}
                    aria-label="Close quick controls"
                    className="rounded-lg p-1 text-[#6B7280] hover:bg-[#EEF1F5] dark:text-[#8E99AA] dark:hover:bg-[#1F2530]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-semibold text-[#10141B] dark:text-[#F3F5F8]">
                    {t('themeLabel')}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['dark', t('themeDark'), Moon],
                        ['light', t('themeLight'), Sun],
                        ['system', t('themeSystem'), Monitor],
                      ] as Array<
                        [ThemePreference, string, React.ComponentType<{ className?: string }>]
                      >
                    ).map(([val, label, Icon]) => {
                      const active = state.preferences.theme === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setTheme(val)}
                          className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'border-[#0A875D] bg-[#E7F7F0] text-[#086A49] dark:border-[#2EE6A6] dark:bg-[#162721] dark:text-[#2EE6A6]'
                              : 'border-[#DCE2EA] bg-white text-[#10141B] hover:bg-[#F3F5F8] dark:border-[#252C38] dark:bg-[#0E1218] dark:text-[#F3F5F8]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#10141B] dark:text-[#F3F5F8]">
                    <Globe className="h-3.5 w-3.5 text-[#0A875D] dark:text-[#2EE6A6]" />
                    <span>{t('languageLabel')}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['en', 'English'],
                        ['hi', 'हिन्दी'],
                        ['gu', 'ગુજરાતી'],
                      ] as Array<[LanguageCode, string]>
                    ).map(([code, label]) => {
                      const active = state.preferences.language === code;
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setLanguage(code)}
                          className={`rounded-lg border py-2 text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'border-[#0A875D] bg-[#E7F7F0] text-[#086A49] dark:border-[#2EE6A6] dark:bg-[#162721] dark:text-[#2EE6A6]'
                              : 'border-[#DCE2EA] bg-white text-[#10141B] hover:bg-[#F3F5F8] dark:border-[#252C38] dark:bg-[#0E1218] dark:text-[#F3F5F8]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-semibold text-[#10141B] dark:text-[#F3F5F8]">
                    {t('fontSizeLabel')}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        ['sm', 'S'],
                        ['md', 'M'],
                        ['lg', 'L'],
                        ['xl', 'XL'],
                      ] as Array<[FontSizePreference, string]>
                    ).map(([sz, label]) => {
                      const active = state.preferences.fontSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setFontSize(sz)}
                          className={`rounded-lg border py-1.5 font-mono text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'border-[#0A875D] bg-[#E7F7F0] text-[#086A49] dark:border-[#2EE6A6] dark:bg-[#162721] dark:text-[#2EE6A6]'
                              : 'border-[#DCE2EA] bg-white text-[#10141B] hover:bg-[#F3F5F8] dark:border-[#252C38] dark:bg-[#0E1218] dark:text-[#F3F5F8]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-[#E4E7EC] pt-3 dark:border-[#222731]">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickPrefsOpen(false);
                      openCsvModal();
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-[#DCE2EA] py-2 text-xs font-semibold text-[#10141B] hover:bg-[#F3F5F8] dark:border-[#252C38] dark:text-[#F3F5F8] dark:hover:bg-[#1C222D]"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{t('importCsv')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickPrefsOpen(false);
                      setActiveScreen('reports');
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-[#DCE2EA] py-2 text-xs font-semibold text-[#10141B] hover:bg-[#F3F5F8] dark:border-[#252C38] dark:text-[#F3F5F8] dark:hover:bg-[#1C222D]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>PDF Reports</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Compact Mobile Top Header */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] px-3.5 flex items-center justify-between gap-2 bg-white/95 dark:bg-[#12151B]/95 backdrop-blur-md border-b border-[#E4E7EC] dark:border-[#222731]">
          <button
            type="button"
            onClick={() =>
              setActiveScreen(workspaceMode === 'business' ? 'business_overview' : 'overview')
            }
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PaceLogo size="sm" />
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={openSearchModal}
              aria-label="Open global search"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#4B5563] dark:text-[#9AA3B2]"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label={`Notifications (${notifications.length})`}
              className="relative flex h-10 w-10 items-center justify-center rounded-lg text-[#4B5563] dark:text-[#9AA3B2]"
            >
              <Bell className="h-4 w-4" />
              {notifications.length > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[9px] font-bold text-[#0D0F12]">
                  {notifications.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => openQuickAdd(null)}
              aria-label={t('addTransaction')}
              className="min-w-[44px] min-h-[38px] px-3 rounded-lg bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </header>

        {/* Storage Error / Recovery Banner */}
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
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-7 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#12151B]/95 backdrop-blur-md border-t border-[#E4E7EC] dark:border-[#222731] grid grid-cols-5 items-center px-1"
      >
        {mobilePrimaryIds.map((screenId) => {
          const item = navItems.find((x) => x.id === screenId)!;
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
          <span className="text-[10px] leading-none truncate max-w-full">{t('navMore')}</span>
        </button>
      </nav>

      {/* Mobile "More" Drawer Sheet */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full max-h-[82vh] overflow-y-auto rounded-t-3xl bg-white dark:bg-[#15181E] border-t border-[#E4E7EC] dark:border-[#252A34] p-5 pb-8 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-display font-semibold text-base">Workspace &amp; More</span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label={t('close')}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9AA3B2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F0F2F6] p-1 dark:bg-[#0D1015]">
              <button
                type="button"
                onClick={() => {
                  setWorkspaceMode('personal');
                  setMoreOpen(false);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold ${
                  workspaceMode === 'personal'
                    ? 'bg-white text-[#10141B] shadow-xs dark:bg-[#1B222C] dark:text-[#2EE6A6]'
                    : 'text-[#5C6675] dark:text-[#8E99AA]'
                }`}
              >
                <User className="h-4 w-4" />
                <span>Personal</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setWorkspaceMode('business');
                  setMoreOpen(false);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold ${
                  workspaceMode === 'business'
                    ? 'bg-white text-[#10141B] shadow-xs dark:bg-[#1B222C] dark:text-[#2EE6A6]'
                    : 'text-[#5C6675] dark:text-[#8E99AA]'
                }`}
              >
                <Building2 className="h-4 w-4" />
                <span>Business</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTheme(state.preferences.theme === 'dark' ? 'light' : 'dark')}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#DCE2EA] px-3 text-xs font-semibold text-[#10141B] dark:border-[#262E3B] dark:text-[#F3F5F8]"
              >
                {state.preferences.theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-600" />
                )}
                <span>{state.preferences.theme === 'dark' ? 'Switch Light' : 'Switch Dark'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setAppView('landing');
                }}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#DCE2EA] px-3 text-xs font-semibold text-[#10141B] dark:border-[#262E3B] dark:text-[#F3F5F8]"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Public Site</span>
              </button>
            </div>

            <div className="space-y-1">
              {mobileMoreItems.map((item) => {
                const Icon = item.icon;
                const active = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveScreen(item.id);
                      setMoreOpen(false);
                    }}
                    className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium cursor-pointer ${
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
