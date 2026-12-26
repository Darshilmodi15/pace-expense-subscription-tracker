import React, { useState } from 'react';
import {
  Sun,
  Moon,
  Monitor,
  Minus,
  Plus,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Database,
  ShieldCheck,
  Globe,
  Sparkles,
  Eye,
  EyeOff,
  Compass,
} from 'lucide-react';
import {
  APP_VERSION,
  type FontSizePreference,
  type LanguageCode,
  type PaceState,
  type PlanId,
  type ThemePreference,
} from '../domain/types';
import { PLAN_DEFINITIONS } from '../domain/entitlements';
import { getTodayIST, isValidDateString } from '../domain/dates';
import {
  parseAndValidateBackupJson,
  serializeBackupJson,
} from '../storage/storage';
import { useApp } from '../contexts/AppContext';
import { downloadTextFile } from '../utils/download';
import { ConfirmDialog } from './ConfirmDialog';

const FONT_SIZES: FontSizePreference[] = ['sm', 'md', 'lg', 'xl'];

const LANGUAGES: Array<{ code: LanguageCode; nativeName: string; englishName: string }> = [
  { code: 'en', nativeName: 'English', englishName: 'English' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi' },
  { code: 'gu', nativeName: 'ગુજરાતી', englishName: 'Gujarati' },
];

const PLAN_ORDER: PlanId[] = ['free', 'personal_pro', 'business', 'enterprise'];

export const SettingsScreen: React.FC = () => {
  const {
    state,
    today,
    isSimulatedDate,
    privacyBlur,
    togglePrivacyBlur,
    startTour,
    setAppView,
    setPlanPreview,
    setTheme,
    setFontSize,
    setLanguage,
    setTodayOverride,
    resetPreferences,
    loadDemoData,
    clearAllData,
    restoreBackupState,
    pushToast,
    t,
  } = useApp();

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<PaceState | null>(null);
  const [backupError, setBackupError] = useState('');

  const currentFontIdx = FONT_SIZES.indexOf(state.preferences.fontSize);

  const handleStepFont = (delta: -1 | 1) => {
    const nextIdx = Math.max(0, Math.min(FONT_SIZES.length - 1, currentFontIdx + delta));
    setFontSize(FONT_SIZES[nextIdx]);
  };

  const handleExportBackup = () => {
    const json = serializeBackupJson(state);
    downloadTextFile(`pace-backup-${today}.json`, json, 'application/json;charset=utf-8');
    pushToast({ message: t('backupExportedToast'), tone: 'success' });
  };

  const handleImportBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupError('');

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseAndValidateBackupJson(text);
      if (!result.ok) {
        setBackupError(result.error);
        return;
      }
      setPendingBackup(result.state);
    };
    reader.readAsText(file);
  };

  const themeOptions: Array<{
    value: ThemePreference;
    labelKey: 'themeLight' | 'themeDark' | 'themeSystem';
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { value: 'light', labelKey: 'themeLight', icon: Sun },
    { value: 'dark', labelKey: 'themeDark', icon: Moon },
    { value: 'system', labelKey: 'themeSystem', icon: Monitor },
  ];

  const fontLabels: Record<FontSizePreference, 'fontSmall' | 'fontDefault' | 'fontLarge' | 'fontExtraLarge'> = {
    sm: 'fontSmall',
    md: 'fontDefault',
    lg: 'fontLarge',
    xl: 'fontExtraLarge',
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {t('settingsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            {t('settingsSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => startTour(false)}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#4338CA]/35 dark:border-[#6366F1]/40 bg-[#EEF2FF] dark:bg-[#6366F1]/15 text-[#4338CA] dark:text-[#A5B4FC] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>Restart Guided Tour</span>
          </button>

          <button
            type="button"
            onClick={() => setAppView('landing')}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-white dark:bg-[#111623] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <Globe className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
            <span>Public Website &amp; Pricing</span>
          </button>
        </div>
      </div>

      {/* 0. Plan & Entitlements Preview (Local Demo) */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold inline-flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC]">
              <Sparkles className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
              <span>Plan &amp; Entitlements Preview</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Local demo switcher to inspect tier limits (accounts, savings goals, PDF reports, Business controls). No real billing or payment checkout is connected in this static preview.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5" role="radiogroup" aria-label="Demo tier preview">
          {PLAN_ORDER.map((id) => {
            const plan = PLAN_DEFINITIONS[id];
            const active = state.planId === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPlanPreview(id)}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#4338CA] dark:border-[#6366F1] bg-[#EEF2FF] dark:bg-[#6366F1]/18 text-[#4338CA] dark:text-[#A5B4FC]'
                    : 'border-[#E6E4DD] dark:border-[#232F46] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8F7F4] dark:hover:bg-[#171F30]'
                }`}
              >
                <div className="text-sm font-semibold">{plan.name}</div>
                <div className="mt-0.5 font-mono text-xs opacity-80">
                  {plan.monthlyPriceInr === null
                    ? 'Custom'
                    : plan.monthlyPriceInr === 0
                      ? '₹0 / mo'
                      : `₹${plan.monthlyPriceInr.toLocaleString('en-IN')} / mo`}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 1. Appearance & Accessibility */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 sm:p-6 space-y-6">
        <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
          {t('appearanceSection')}
        </h2>

        {/* Theme Selector */}
        <div className="space-y-2">
          <div className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
            {t('themeLabel')}
          </div>
          <div className="grid grid-cols-3 gap-2 max-w-md" role="radiogroup" aria-label={t('themeLabel')}>
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const active = state.preferences.theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTheme(opt.value)}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#4338CA] dark:border-[#6366F1] bg-[#EEF2FF] dark:bg-[#6366F1]/18 text-[#4338CA] dark:text-[#A5B4FC] font-semibold'
                      : 'border-[#E6E4DD] dark:border-[#232F46] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8F7F4] dark:hover:bg-[#171F30]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t(opt.labelKey)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Privacy Blur Mode */}
        <div className="pt-5 border-t border-[#E6E4DD] dark:border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
              Privacy Blur Mode (Shift+P)
            </div>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Softly blurs all currency figures across dashboards, tables, and charts for safe screen-sharing or public viewing.
            </p>
          </div>
          <button
            type="button"
            onClick={togglePrivacyBlur}
            className={`min-h-[42px] px-4 py-2 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              privacyBlur
                ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] dark:border-[#6366F1] dark:bg-[#6366F1]/20 dark:text-[#A5B4FC]'
                : 'border-[#E6E4DD] dark:border-[#232F46] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8F7F4] dark:hover:bg-[#171F30]'
            }`}
          >
            {privacyBlur ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <span>{privacyBlur ? 'Reveal Amounts' : 'Blur Amounts'}</span>
          </button>
        </div>

        {/* Font Size Selector + Stepper */}
        <div className="pt-5 border-t border-[#E6E4DD] dark:border-[#1E293B] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
              {t('fontSizeLabel')}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStepFont(-1)}
                disabled={currentFontIdx <= 0}
                aria-label={t('decreaseFont')}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl border border-[#E6E4DD] dark:border-[#232F46] hover:bg-[#F8F7F4] dark:hover:bg-[#171F30] disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleStepFont(1)}
                disabled={currentFontIdx >= FONT_SIZES.length - 1}
                aria-label={t('increaseFont')}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl border border-[#E6E4DD] dark:border-[#232F46] hover:bg-[#F8F7F4] dark:hover:bg-[#171F30] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
            role="radiogroup"
            aria-label={t('fontSizeLabel')}
          >
            {FONT_SIZES.map((size) => {
              const active = state.preferences.fontSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setFontSize(size)}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#4338CA] dark:border-[#6366F1] bg-[#EEF2FF] dark:bg-[#6366F1]/18 text-[#4338CA] dark:text-[#A5B4FC] font-semibold'
                      : 'border-[#E6E4DD] dark:border-[#232F46] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8F7F4] dark:hover:bg-[#171F30]'
                  }`}
                >
                  {t(fontLabels[size])}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Language */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 sm:p-6 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {t('languageSection')}
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {t('languageHelp')}
          </p>
        </div>

        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-xl"
          role="radiogroup"
          aria-label={t('languageLabel')}
        >
          {LANGUAGES.map((item) => {
            const active = state.preferences.language === item.code;
            return (
              <button
                key={item.code}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setLanguage(item.code)}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#4338CA] dark:border-[#6366F1] bg-[#EEF2FF] dark:bg-[#6366F1]/18 text-[#4338CA] dark:text-[#A5B4FC]'
                    : 'border-[#E6E4DD] dark:border-[#232F46] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8F7F4] dark:hover:bg-[#171F30]'
                }`}
              >
                <div className="text-sm font-semibold">{item.nativeName}</div>
                <div className="text-xs opacity-75">{item.englishName}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Date & Currency */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 sm:p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
          {t('dateCurrencySection')}
        </h2>

        <div className="space-y-2">
          <label htmlFor="settings-today-date" className="block text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
            {t('simulatedTodayLabel')}
          </label>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {t('simulatedTodayHelp')}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <input
              id="settings-today-date"
              type="date"
              value={today}
              onChange={(e) => {
                if (isValidDateString(e.target.value)) {
                  setTodayOverride(e.target.value);
                }
              }}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
            />
            {isSimulatedDate && (
              <button
                type="button"
                onClick={() => setTodayOverride(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] hover:bg-[#F8F7F4] dark:hover:bg-[#171F30] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {t('useLiveIstToday')} ({getTodayIST()})
              </button>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-[#E6E4DD] dark:border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
            {t('currencyLabel')}
          </div>
          <div className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
            {t('currencyValue')}
          </div>
        </div>
      </section>

      {/* 4. Data & Backups */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 sm:p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
          {t('dataManagementSection')}
        </h2>

        {/* Demo Data */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
              {t('loadDemoData')}
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              {t('loadDemoHelp')}
            </p>
          </div>
          <button
            type="button"
            onClick={loadDemoData}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Database className="w-4 h-4" aria-hidden="true" />
            <span>{t('loadDemoData')}</span>
          </button>
        </div>

        {/* JSON Backup Export & Restore */}
        <div className="pt-4 border-t border-[#E6E4DD] dark:border-[#1E293B] space-y-3">
          <div>
            <div className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
              {t('exportBackupJson')} / {t('importBackupJson')}
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              {t('backupHelp')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportBackup}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] hover:bg-[#F8F7F4] dark:hover:bg-[#171F30] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{t('exportBackupJson')}</span>
            </button>
            <label className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] hover:bg-[#F8F7F4] dark:hover:bg-[#171F30] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer">
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{t('importBackupJson')}</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportBackupFile}
                className="sr-only"
              />
            </label>
          </div>
          {backupError && (
            <p role="alert" className="text-xs text-[#BE123C] dark:text-[#FB7185]">
              {backupError}
            </p>
          )}
        </div>

        {/* Reset Preferences & Clear All Data */}
        <div className="pt-4 border-t border-[#E6E4DD] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={resetPreferences}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] hover:bg-[#F8F7F4] dark:hover:bg-[#171F30] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{t('resetPreferences')}</span>
          </button>

          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-[#BE123C] dark:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-950/40 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>{t('clearAllData')}</span>
          </button>
        </div>
      </section>

      {/* 5. About PACE & Privacy */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {t('aboutSection')}
          </h2>
          <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
            {t('appVersionLabel')} {APP_VERSION}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
          {t('aboutDescription')}
        </p>
        <div className="pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B] flex items-start gap-3">
          <ShieldCheck
            className="w-5 h-5 shrink-0 mt-0.5 text-[#4338CA] dark:text-[#818CF8]"
            aria-hidden="true"
          />
          <div>
            <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {t('privacyTitle')}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              {t('privacyDescription')}
            </p>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={clearConfirmOpen}
        title={t('clearAllConfirmTitle')}
        body={t('clearAllConfirmBody')}
        confirmLabel={t('clearAllData')}
        destructive
        onCancel={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          clearAllData();
          setClearConfirmOpen(false);
        }}
      />

      <ConfirmDialog
        open={pendingBackup !== null}
        title={t('restoreBackupConfirmTitle')}
        body={t('restoreBackupConfirmBody', {
          txCount: pendingBackup?.transactions.length ?? 0,
          subCount: pendingBackup?.subscriptions.length ?? 0,
        })}
        confirmLabel={t('confirm')}
        onCancel={() => setPendingBackup(null)}
        onConfirm={() => {
          if (pendingBackup) restoreBackupState(pendingBackup);
          setPendingBackup(null);
        }}
      />
    </div>
  );
};
