import React, { useEffect, useState } from 'react';
import { X, ArrowRight, CheckCircle2, Info, Building2, User } from 'lucide-react';
import type { LanguageCode, ThemePreference, WorkspaceMode } from '../domain/types';
import { PaceLogo } from './PaceLogo';

interface AuthOnboardingModalProps {
  open: boolean;
  initialMode?: 'signin' | 'signup' | 'onboarding';
  currentLanguage: LanguageCode;
  currentTheme: ThemePreference;
  onClose: () => void;
  onComplete: (opts: {
    name: string;
    email: string;
    workspace: WorkspaceMode;
    language: LanguageCode;
    theme: ThemePreference;
    startMode: 'demo' | 'blank';
  }) => void;
}

export const AuthOnboardingModal: React.FC<AuthOnboardingModalProps> = ({
  open,
  initialMode = 'signin',
  currentLanguage,
  currentTheme,
  onClose,
  onComplete,
}) => {
  const [tab, setTab] = useState<'signin' | 'signup' | 'reset' | 'onboarding'>(initialMode);
  const [name, setName] = useState('Aarav Sharma');
  const [email, setEmail] = useState('aarav@pace.demo');
  const [workspace, setWorkspace] = useState<WorkspaceMode>('personal');
  const [language, setLanguage] = useState<LanguageCode>(currentLanguage);
  const [theme, setTheme] = useState<ThemePreference>(currentTheme);
  const [startMode, setStartMode] = useState<'demo' | 'blank'>('demo');
  const [resetSent, setResetSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync tab & preferences each time modal opens so reopening never shows stale state
  useEffect(() => {
    if (open) {
      setTab(initialMode);
      setLanguage(currentLanguage);
      setTheme(currentTheme);
      setError(null);
      setResetSent(false);
    }
  }, [open, initialMode, currentLanguage, currentTheme]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleAuthNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address to continue.');
      return;
    }
    if (tab === 'signup' && !name.trim()) {
      setError('Enter your name to personalize the preview workspace.');
      return;
    }
    setError(null);
    if (tab === 'reset') {
      setResetSent(true);
      return;
    }
    setTab('onboarding');
  };

  const handleFinishOnboarding = () => {
    onComplete({
      name: name.trim() || 'Aarav Sharma',
      email: email.trim() || 'aarav@pace.demo',
      workspace,
      language,
      theme,
      startMode,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C14]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xl dark:border-[#1E293B] dark:bg-[#111623]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6E4DD] px-6 py-4 dark:border-[#1E293B]">
          <PaceLogo size="sm" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F2F1EC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#171F30] dark:hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Honest Local Preview disclosure */}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#4338CA]/25 bg-[#EEF2FF] p-3 text-xs text-[#312E81] dark:border-[#6366F1]/30 dark:bg-[#6366F1]/12 dark:text-[#C7D2FE]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4338CA] dark:text-[#818CF8]" />
            <p>
              <strong>Local Demo Preview:</strong> This workspace runs locally in your browser with
              no external server authentication or password storage. Enter any display profile to
              configure your session.
            </p>
          </div>

          {tab !== 'onboarding' ? (
            <>
              <div className="flex gap-1.5 rounded-xl bg-[#F2F1EC] p-1 dark:bg-[#0D121F]">
                {(['signin', 'signup', 'reset'] as const).map((item) => {
                  const active = tab === item;
                  const label =
                    item === 'signin'
                      ? 'Sign In'
                      : item === 'signup'
                        ? 'Create Preview'
                        : 'Reset Help';
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setTab(item);
                        setError(null);
                        setResetSent(false);
                      }}
                      className={`flex-1 whitespace-nowrap rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#1E293B] dark:text-[#F8FAFC]'
                          : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleAuthNext} className="space-y-4">
                <h2
                  id="auth-modal-title"
                  className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {tab === 'signin'
                    ? 'Enter your PACE workspace'
                    : tab === 'signup'
                      ? 'Configure your workspace profile'
                      : 'Password recovery in local mode'}
                </h2>

                {tab === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="mb-1.5 block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
                    >
                      Display Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#4338CA] dark:border-[#232F46] dark:bg-[#171F30] dark:text-[#F8FAFC]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1.5 block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#4338CA] dark:border-[#232F46] dark:bg-[#171F30] dark:text-[#F8FAFC]"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
                    {error}
                  </p>
                )}

                {resetSent && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-[#047857] dark:text-[#34D399]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      No password is stored in Local Demo Mode. Switch to Sign In to open your
                      workspace immediately.
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] px-4 py-3 text-sm font-semibold text-white transition cursor-pointer"
                >
                  <span>
                    {tab === 'reset' ? 'Check Local Recovery Status' : 'Continue to Workspace Setup'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="space-y-5">
              <div>
                <h2
                  id="auth-modal-title"
                  className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  Tailor your starting workspace
                </h2>
                <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  You can switch between Personal and Business workspaces or adjust preferences at
                  any time.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setWorkspace('personal')}
                  className={`flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                    workspace === 'personal'
                      ? 'border-[#4338CA] bg-[#EEF2FF] text-[#0F172A] dark:border-[#6366F1] dark:bg-[#6366F1]/15 dark:text-[#F8FAFC]'
                      : 'border-[#E6E4DD] bg-white text-[#0F172A] hover:border-[#94A3B8] dark:border-[#232F46] dark:bg-[#171F30] dark:text-[#F8FAFC]'
                  }`}
                >
                  <User className="h-5 w-5 text-[#4338CA] dark:text-[#818CF8]" />
                  <div>
                    <div className="text-sm font-semibold">Personal Finance</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Safe-to-Spend, budgets, goals &amp; renewals
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkspace('business')}
                  className={`flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                    workspace === 'business'
                      ? 'border-[#4338CA] bg-[#EEF2FF] text-[#0F172A] dark:border-[#6366F1] dark:bg-[#6366F1]/15 dark:text-[#F8FAFC]'
                      : 'border-[#E6E4DD] bg-white text-[#0F172A] hover:border-[#94A3B8] dark:border-[#232F46] dark:bg-[#171F30] dark:text-[#F8FAFC]'
                  }`}
                >
                  <Building2 className="h-5 w-5 text-[#4338CA] dark:text-[#818CF8]" />
                  <div>
                    <div className="text-sm font-semibold">Business Finance</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Approvals, invoices, team roles &amp; audit log
                    </div>
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] px-3 py-2.5 text-sm text-[#0F172A] dark:border-[#232F46] dark:bg-[#171F30] dark:text-[#F8FAFC]"
                  >
                    <option value="en">English (INR)</option>
                    <option value="hi">हिन्दी (Hindi)</option>
                    <option value="gu">ગુજરાતી (Gujarati)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    Appearance
                  </label>
                  <select
                    value={theme}
                    onChange={(e) => setTheme(e.target.value as ThemePreference)}
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] px-3 py-2.5 text-sm text-[#0F172A] dark:border-[#232F46] dark:bg-[#171F30] dark:text-[#F8FAFC]"
                  >
                    <option value="light">Warm Alabaster Light</option>
                    <option value="dark">Midnight Sapphire Dark</option>
                    <option value="system">Match System</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setStartMode('demo')}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition cursor-pointer ${
                    startMode === 'demo'
                      ? 'border-[#4338CA] bg-[#EEF2FF] text-[#0F172A] dark:border-[#6366F1] dark:bg-[#6366F1]/15 dark:text-[#F8FAFC]'
                      : 'border-[#E6E4DD] text-[#475569] dark:border-[#232F46] dark:text-[#94A3B8]'
                  }`}
                >
                  <div className="font-semibold">Pre-loaded 6-Month Demo</div>
                  <div className="mt-0.5 text-[11px] opacity-80">
                    Explore realistic personal + business data right away
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setStartMode('blank')}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition cursor-pointer ${
                    startMode === 'blank'
                      ? 'border-[#4338CA] bg-[#EEF2FF] text-[#0F172A] dark:border-[#6366F1] dark:bg-[#6366F1]/15 dark:text-[#F8FAFC]'
                      : 'border-[#E6E4DD] text-[#475569] dark:border-[#232F46] dark:text-[#94A3B8]'
                  }`}
                >
                  <div className="font-semibold">Blank Workspace</div>
                  <div className="mt-0.5 text-[11px] opacity-80">
                    Start fresh with zero records
                  </div>
                </button>
              </div>

              <button
                type="button"
                onClick={handleFinishOnboarding}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] px-4 py-3 text-sm font-semibold text-white transition cursor-pointer"
              >
                <span>Launch PACE Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
