import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  CalendarClock,
  CheckSquare,
  Compass,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Home,
  LayoutDashboard,
  Menu,
  Moon,
  PieChart,
  Plus,
  Receipt,
  Repeat,
  RotateCcw,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  Target,
  User,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import type { LanguageCode, NavScreen } from '../domain/types';
import { addDays, addMonthsToMonthKey, daysInMonth, formatDateParts, formatShortDate, getMonthKey, parseMonthKey } from '../domain/dates';
import { exportTransactionsToCsv } from '../domain/csv';
import { PaceLogo } from './PaceLogo';

interface NavGroup {
  label: string;
  items: Array<{ id: NavScreen; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    today,
    isSimulatedDate,
    resolvedTheme,
    setAppView,
    workspaceMode,
    setWorkspaceMode,
    activeScreen,
    setActiveScreen,
    openQuickAdd,
    openSearchModal,
    notifications,
    setNotificationsOpen,
    setTheme,
    setLanguage,
    setTodayOverride,
    privacyBlur,
    togglePrivacyBlur,
    startTour,
    scopedTransactions,
    storageAlert,
    dismissStorageAlert,
    resetCorruptStorageWithDemo,
    pushToast,
    t,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [timeTravelOpen, setTimeTravelOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);

  const timeTravelRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);

  const lang = state.preferences.language;

  // Close popovers on outside click and Escape
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (
        timeTravelOpen &&
        timeTravelRef.current &&
        !timeTravelRef.current.contains(e.target as Node)
      ) {
        setTimeTravelOpen(false);
      }
      if (
        controlsOpen &&
        controlsRef.current &&
        !controlsRef.current.contains(e.target as Node)
      ) {
        setControlsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTimeTravelOpen(false);
        setControlsOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [timeTravelOpen, controlsOpen]);

  const personalGroups: NavGroup[] = [
    {
      label: 'CORE TRACKING',
      items: [
        { id: 'overview', label: t('navOverview'), icon: LayoutDashboard },
        { id: 'transactions', label: t('navTransactions'), icon: ArrowLeftRight },
        { id: 'subscriptions', label: t('navSubscriptions'), icon: Repeat },
        { id: 'budgets', label: t('navBudgets'), icon: PieChart },
      ],
    },
    {
      label: 'PLANNING & WEALTH',
      items: [
        { id: 'accounts', label: t('navAccounts'), icon: CreditCard },
        { id: 'bills', label: t('navBills'), icon: Receipt },
        { id: 'goals', label: t('navGoals'), icon: Target },
        { id: 'calendar', label: t('navCalendar'), icon: Calendar },
      ],
    },
    {
      label: 'INTELLIGENCE',
      items: [
        { id: 'analytics', label: t('navAnalytics'), icon: BarChart3 },
        { id: 'reports', label: t('navReports'), icon: FileText },
        { id: 'settings', label: t('navSettings'), icon: Settings },
      ],
    },
  ];

  const businessGroups: NavGroup[] = [
    {
      label: 'OPERATIONS',
      items: [
        { id: 'business_overview', label: t('navBusinessOverview'), icon: Building2 },
        { id: 'business_approvals', label: t('navBusinessApprovals'), icon: CheckSquare },
        { id: 'business_invoices', label: t('navBusinessInvoices'), icon: FileSpreadsheet },
        { id: 'transactions', label: t('navTransactions'), icon: ArrowLeftRight },
      ],
    },
    {
      label: 'TREASURY & CONTROLS',
      items: [
        { id: 'accounts', label: t('navAccounts'), icon: CreditCard },
        { id: 'budgets', label: t('navBudgets'), icon: PieChart },
        { id: 'bills', label: t('navBills'), icon: Receipt },
        { id: 'business_team', label: t('navBusinessTeam'), icon: Users },
      ],
    },
    {
      label: 'INTELLIGENCE',
      items: [
        { id: 'analytics', label: t('navAnalytics'), icon: BarChart3 },
        { id: 'reports', label: t('navReports'), icon: FileText },
        { id: 'settings', label: t('navSettings'), icon: Settings },
      ],
    },
  ];

  const navGroups = workspaceMode === 'personal' ? personalGroups : businessGroups;

  const mobileTabs: Array<{
    id: NavScreen;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> =
    workspaceMode === 'personal'
      ? [
          { id: 'overview', label: t('navOverview'), icon: LayoutDashboard },
          { id: 'transactions', label: t('navTransactions'), icon: ArrowLeftRight },
          { id: 'subscriptions', label: t('navSubscriptions'), icon: Repeat },
          { id: 'budgets', label: t('navBudgets'), icon: PieChart },
        ]
      : [
          { id: 'business_overview', label: t('navOverview'), icon: Building2 },
          { id: 'business_approvals', label: t('navBusinessApprovals'), icon: CheckSquare },
          { id: 'business_invoices', label: 'Invoices', icon: FileSpreadsheet },
          { id: 'transactions', label: 'Ledger', icon: ArrowLeftRight },
        ];

  const jumpEndOfMonth = () => {
    const mk = getMonthKey(today);
    const p = parseMonthKey(mk);
    if (!p) return;
    setTodayOverride(formatDateParts(p.year, p.month, daysInMonth(p.year, p.month)));
    setTimeTravelOpen(false);
  };

  const jumpNextMonth = () => {
    const nextMk = addMonthsToMonthKey(getMonthKey(today), 1);
    const p = parseMonthKey(nextMk);
    if (!p) return;
    setTodayOverride(formatDateParts(p.year, p.month, 15));
    setTimeTravelOpen(false);
  };

  const handleQuickExportCsv = () => {
    const csv = exportTransactionsToCsv(scopedTransactions, { excludeTransfers: true });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pace-${workspaceMode}-transactions-${today}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushToast({ message: t('csvExportSuccess'), tone: 'success' });
    setControlsOpen(false);
  };

  const handleDownloadRawCorrupt = () => {
    if (!storageAlert?.rawCorruptData) return;
    const blob = new Blob([storageAlert.rawCorruptData], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pace-corrupt-storage-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex bg-[#F8F7F4] dark:bg-[#090C14] text-[#0F172A] dark:text-[#F8FAFC]">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[#E6E4DD] dark:border-[#1E293B] bg-white dark:bg-[#111623] z-20">
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E6E4DD] dark:border-[#1E293B]">
          <button
            type="button"
            onClick={() => setAppView('landing')}
            className="text-left focus:outline-none cursor-pointer"
            title="Return to PACE Landing Page"
          >
            <PaceLogo size="sm" />
          </button>
          <button
            type="button"
            onClick={() => setAppView('landing')}
            aria-label="Home landing page"
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        {/* Workspace Switcher */}
        <div className="px-4 pt-4 pb-2">
          <div
            className="grid grid-cols-2 p-1 rounded-xl bg-[#F2F1EC] dark:bg-[#090C14] border border-[#E6E4DD] dark:border-[#1E293B]"
            role="group"
            aria-label="Workspace mode"
          >
            <button
              type="button"
              onClick={() => setWorkspaceMode('personal')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                workspaceMode === 'personal'
                  ? 'bg-white dark:bg-[#171F30] text-[#4338CA] dark:text-[#A5B4FC] shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              {t('personalWorkspace')}
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode('business')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                workspaceMode === 'business'
                  ? 'bg-white dark:bg-[#171F30] text-[#4338CA] dark:text-[#A5B4FC] shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              {t('businessWorkspace')}
            </button>
          </div>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5" aria-label="Primary navigation">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-3 pb-1 text-[10px] font-semibold tracking-wider text-[#64748B] dark:text-[#64748B]">
                {group.label}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveScreen(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#EEF2FF] dark:bg-[#6366F1]/16 text-[#3730A3] dark:text-[#A5B4FC] font-semibold'
                        : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar Profile Footnote */}
        <div className="p-4 border-t border-[#E6E4DD] dark:border-[#1E293B]">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="font-semibold truncate">{state.profile.name}</p>
              <p className="text-[#64748B] dark:text-[#94A3B8] truncate">
                {workspaceMode === 'business'
                  ? state.business.organizationName
                  : '100% Local Storage'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveScreen('settings')}
              aria-label={t('navSettings')}
              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Persistent Top Utility Bar */}
        <header className="sticky top-0 z-20 h-16 border-b border-[#E6E4DD] dark:border-[#1E293B] bg-white/92 dark:bg-[#111623]/92 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
          {/* Left: Mobile Brand + Desktop Search Trigger */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setAppView('landing')}
              className="lg:hidden shrink-0 cursor-pointer"
              aria-label="PACE Home"
            >
              <PaceLogo size="sm" showWordmark />
            </button>

            <button
              type="button"
              onClick={openSearchModal}
              className="hidden sm:inline-flex items-center gap-2.5 px-3.5 py-2 min-h-[38px] w-56 xl:w-72 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#090C14] text-xs text-[#64748B] dark:text-[#94A3B8] hover:border-[#CBD5E1] dark:hover:border-[#334155] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate flex-1 text-left">{t('search')}...</span>
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right: Time-Travel Pill, Theme, Privacy Blur, Tour, Notifications, Controls, Primary CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Date Time-Travel Popover Pill */}
            <div className="relative" ref={timeTravelRef}>
              <button
                type="button"
                data-tour="time-travel"
                onClick={() => setTimeTravelOpen((prev) => !prev)}
                aria-expanded={timeTravelOpen}
                aria-label={t('timeTravelTitle')}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isSimulatedDate
                    ? 'border-[#B45309]/40 bg-[#FFFBEB] text-[#B45309] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] dark:border-[#FBBF24]/30'
                    : 'border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#CBD5E1]'
                }`}
              >
                <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">{t('todayLabel')}:</span>
                <span className="font-mono">{formatShortDate(today, lang)}</span>
              </button>

              {timeTravelOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#E6E4DD] dark:border-[#232F46] bg-white dark:bg-[#111623] shadow-xl p-4 space-y-3 z-40">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {t('timeTravelTitle')}
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {today}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-snug">
                    Simulate any date to verify Safe-to-Spend, renewal urgency, and carry-over math live.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTodayOverride(addDays(today, 1));
                        setTimeTravelOpen(false);
                      }}
                      className="px-2.5 py-2 rounded-lg bg-[#F2F1EC] dark:bg-[#171F30] hover:bg-[#EEF2FF] dark:hover:bg-[#6366F1]/20 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      +1 Day
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTodayOverride(addDays(today, 7));
                        setTimeTravelOpen(false);
                      }}
                      className="px-2.5 py-2 rounded-lg bg-[#F2F1EC] dark:bg-[#171F30] hover:bg-[#EEF2FF] dark:hover:bg-[#6366F1]/20 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      +7 Days
                    </button>
                    <button
                      type="button"
                      onClick={jumpEndOfMonth}
                      className="px-2.5 py-2 rounded-lg bg-[#F2F1EC] dark:bg-[#171F30] hover:bg-[#EEF2FF] dark:hover:bg-[#6366F1]/20 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      End of Month
                    </button>
                    <button
                      type="button"
                      onClick={jumpNextMonth}
                      className="px-2.5 py-2 rounded-lg bg-[#F2F1EC] dark:bg-[#171F30] hover:bg-[#EEF2FF] dark:hover:bg-[#6366F1]/20 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Next Month
                    </button>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                      Pick exact date
                    </label>
                    <input
                      type="date"
                      value={today}
                      onChange={(e) => {
                        if (e.target.value) setTodayOverride(e.target.value);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] text-xs font-mono"
                    />
                  </div>
                  {isSimulatedDate && (
                    <button
                      type="button"
                      onClick={() => {
                        setTodayOverride(null);
                        setTimeTravelOpen(false);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#4338CA] dark:bg-[#6366F1] text-white text-xs font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {t('timeTravelReset')}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 1-Click Theme Toggle */}
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FBBF24]" />
              ) : (
                <Moon className="w-4 h-4 text-[#4338CA]" />
              )}
            </button>

            {/* Privacy Blur Toggle (Shift+P) */}
            <button
              type="button"
              onClick={togglePrivacyBlur}
              aria-label={privacyBlur ? t('privacyBlurOn') : t('privacyBlurOff')}
              title="Toggle Privacy Blur (Shift+P)"
              className={`hidden md:flex p-2 min-w-[38px] min-h-[38px] items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                privacyBlur
                  ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] dark:bg-[#6366F1]/20 dark:text-[#A5B4FC]'
                  : 'border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] text-[#475569] dark:text-[#CBD5E1]'
              }`}
            >
              {privacyBlur ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>

            {/* Guided Tour Button */}
            <button
              type="button"
              onClick={() => startTour(false)}
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#4338CA] dark:hover:text-[#A5B4FC] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" />
              {t('startGuidedTour')}
            </button>

            {/* Notifications Bell */}
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label={t('notificationsTitle')}
              className="relative p-2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#BE123C] text-white text-[10px] font-bold flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </button>

            {/* Quick Language & Export Controls Popover */}
            <div className="relative hidden sm:block" ref={controlsRef}>
              <button
                type="button"
                onClick={() => setControlsOpen((prev) => !prev)}
                aria-expanded={controlsOpen}
                aria-label="Quick display, language, and export controls"
                className="p-2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              {controlsOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#E6E4DD] dark:border-[#232F46] bg-white dark:bg-[#111623] shadow-xl p-3.5 space-y-3 z-40">
                  <div>
                    <p className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                      {t('languageLabel')}
                    </p>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { code: 'en', label: 'English' },
                          { code: 'hi', label: 'हिन्दी' },
                          { code: 'gu', label: 'ગુજરાતી' },
                        ] as Array<{ code: LanguageCode; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => setLanguage(opt.code)}
                          className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                            lang === opt.code
                              ? 'bg-[#4338CA] dark:bg-[#6366F1] text-white'
                              : 'bg-[#F2F1EC] dark:bg-[#171F30] text-[#475569] dark:text-[#94A3B8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E6E4DD] dark:border-[#1E293B] space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        togglePrivacyBlur();
                        setControlsOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] cursor-pointer"
                    >
                      {privacyBlur ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {privacyBlur ? 'Disable Privacy Blur' : 'Enable Privacy Blur (Shift+P)'}
                    </button>
                    <button
                      type="button"
                      onClick={handleQuickExportCsv}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {t('exportCsv')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Primary Add Transaction CTA */}
            <button
              type="button"
              onClick={() => openQuickAdd(null)}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 min-h-[38px] rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{t('addTransaction')}</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </header>

        {/* Storage Error Recovery Banner */}
        {storageAlert && (
          <div
            role="alert"
            className="mx-4 sm:mx-6 mt-4 p-4 rounded-2xl border border-[#BE123C]/30 bg-[#FFF1F2] dark:bg-[#FB7185]/12 text-[#BE123C] dark:text-[#FB7185] flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-bold">
                  {storageAlert.kind === 'corrupt'
                    ? t('storageCorruptTitle')
                    : storageAlert.kind === 'quota'
                      ? t('storageQuotaTitle')
                      : t('storageBlockedTitle')}
                </p>
                <p className="opacity-90 mt-0.5">{storageAlert.message}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {storageAlert.rawCorruptData && (
                <button
                  type="button"
                  onClick={handleDownloadRawCorrupt}
                  className="px-3 py-1.5 rounded-lg border border-current text-xs font-semibold cursor-pointer"
                >
                  {t('downloadRawBackup')}
                </button>
              )}
              {storageAlert.kind === 'corrupt' && (
                <button
                  type="button"
                  onClick={resetCorruptStorageWithDemo}
                  className="px-3 py-1.5 rounded-lg bg-[#BE123C] text-white text-xs font-semibold cursor-pointer"
                >
                  {t('resetStorageStartFresh')}
                </button>
              )}
              <button
                type="button"
                onClick={dismissStorageAlert}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold underline cursor-pointer"
              >
                {t('dismissWarning')}
              </button>
            </div>
          </div>
        )}

        {/* Main Scrollable Content */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-20">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-20 h-16 border-t border-[#E6E4DD] dark:border-[#1E293B] bg-white/95 dark:bg-[#111623]/95 backdrop-blur-md grid grid-cols-5 px-1"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeScreen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveScreen(tab.id);
                setMobileMenuOpen(false);
              }}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-semibold cursor-pointer ${
                active
                  ? 'text-[#4338CA] dark:text-[#A5B4FC]'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[70px]">{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          className={`flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-semibold cursor-pointer ${
            mobileMenuOpen
              ? 'text-[#4338CA] dark:text-[#A5B4FC]'
              : 'text-[#64748B] dark:text-[#94A3B8]'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span>{t('navMore')}</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-xs flex items-end"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full max-h-[82vh] overflow-y-auto rounded-t-3xl bg-white dark:bg-[#111623] border-t border-[#E6E4DD] dark:border-[#1E293B] p-5 pb-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-base">Workspace &amp; Navigation</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={t('close')}
                className="p-2 rounded-xl bg-[#F2F1EC] dark:bg-[#171F30] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile Workspace Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F2F1EC] dark:bg-[#090C14]">
              <button
                type="button"
                onClick={() => {
                  setWorkspaceMode('personal');
                  setMobileMenuOpen(false);
                }}
                className={`py-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  workspaceMode === 'personal'
                    ? 'bg-white dark:bg-[#171F30] text-[#4338CA] dark:text-[#A5B4FC] shadow-xs'
                    : 'text-[#64748B]'
                }`}
              >
                {t('personalWorkspace')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setWorkspaceMode('business');
                  setMobileMenuOpen(false);
                }}
                className={`py-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  workspaceMode === 'business'
                    ? 'bg-white dark:bg-[#171F30] text-[#4338CA] dark:text-[#A5B4FC] shadow-xs'
                    : 'text-[#64748B]'
                }`}
              >
                {t('businessWorkspace')}
              </button>
            </div>

            {/* All Navigation Destinations */}
            <div className="grid grid-cols-2 gap-2">
              {navGroups.flatMap((g) => g.items).map((item) => {
                const Icon = item.icon;
                const active = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveScreen(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2.5 px-3 py-3 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer ${
                      active
                        ? 'bg-[#EEF2FF] dark:bg-[#6366F1]/20 text-[#3730A3] dark:text-[#A5B4FC]'
                        : 'bg-[#F8F7F4] dark:bg-[#171F30] text-[#0F172A] dark:text-[#F8FAFC]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Mobile Utilities (Theme, Tour, Privacy Blur, Search) */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E6E4DD] dark:border-[#1E293B]">
              <button
                type="button"
                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                className="flex items-center justify-center gap-2 py-2.5 min-h-[44px] rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold cursor-pointer"
              >
                {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                {resolvedTheme === 'dark' ? t('themeLight') : t('themeDark')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  startTour(false);
                }}
                className="flex items-center justify-center gap-2 py-2.5 min-h-[44px] rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                {t('landingStartTour')}
              </button>
              <button
                type="button"
                onClick={() => {
                  togglePrivacyBlur();
                  setMobileMenuOpen(false);
                }}
                className="flex items-center justify-center gap-2 py-2.5 min-h-[44px] rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold cursor-pointer"
              >
                {privacyBlur ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                Privacy Blur
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openSearchModal();
                }}
                className="flex items-center justify-center gap-2 py-2.5 min-h-[44px] rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold cursor-pointer"
              >
                <Search className="w-4 h-4" />
                Command ⌘K
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
