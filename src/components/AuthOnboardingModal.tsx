import React, { useState } from 'react';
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#DCE2EA] bg-white shadow-2xl dark:border-[#242B36] dark:bg-[#13171E]">
        <div className="flex items-center justify-between border-b border-[#E5E9F0] px-6 py-4 dark:border-[#222832]">
          <PaceLogo size="sm" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#5C6675] hover:bg-[#F0F2F6] hover:text-[#10141B] dark:text-[#8E99AA] dark:hover:bg-[#1C222D] dark:hover:text-[#F3F5F8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Honest Local Preview disclosure */}
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-600/25 bg-emerald-500/10 p-3 text-xs text-[#0B3B2B] dark:text-[#B9F8E0]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-[#2EE6A6]" />
            <p>
              <strong>Local Demo Preview:</strong> This workspace runs locally in your browser with
              no external server authentication or password storage. Enter any display profile to
              configure your session.
            </p>
          </div>

          {tab !== 'onboarding' ? (
            <>
              <div className="flex gap-2 rounded-xl bg-[#F3F5F8] p-1 dark:bg-[#0D1015]">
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
                      className={`flex-1 whitespace-nowrap rounded-lg py-2 text-xs font-semibold transition ${
                        active
                          ? 'bg-white text-[#10141B] shadow-sm dark:bg-[#1B222C] dark:text-[#F3F5F8]'
                          : 'text-[#5C6675] hover:text-[#10141B] dark:text-[#8E99AA] dark:hover:text-[#F3F5F8]'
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
                  className="font-display text-xl font-bold text-[#10141B] dark:text-[#F3F5F8]"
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
                      className="mb-1.5 block text-xs font-semibold text-[#374151] dark:text-[#CBD5E1]"
                    >
                      Display Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full rounded-xl border border-[#D4DBE5] bg-white px-3.5 py-2.5 text-sm text-[#10141B] outline-none focus:border-[#14B881] dark:border-[#2A3240] dark:bg-[#0D1015] dark:text-[#F3F5F8]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1.5 block text-xs font-semibold text-[#374151] dark:text-[#CBD5E1]"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-xl border border-[#D4DBE5] bg-white px-3.5 py-2.5 text-sm text-[#10141B] outline-none focus:border-[#14B881] dark:border-[#2A3240] dark:bg-[#0D1015] dark:text-[#F3F5F8]"
                  />
                </div>

                {error && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
                )}

                {resetSent && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      No password is stored in Local Demo Mode. Switch to Sign In to open your
                      workspace immediately.
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#10141B] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95 dark:bg-[#2EE6A6] dark:text-[#071510]"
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
                  className="font-display text-xl font-bold text-[#10141B] dark:text-[#F3F5F8]"
                >
                  Tailor your starting workspace
                </h2>
                <p className="mt-1 text-xs text-[#5C6675] dark:text-[#8E99AA]">
                  You can switch between Personal and Business workspaces or adjust preferences at
                  any time.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setWorkspace('personal')}
                  className={`flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition ${
                    workspace === 'personal'
                      ? 'border-[#14B881] bg-emerald-500/10 text-[#10141B] dark:border-[#2EE6A6] dark:text-[#F3F5F8]'
                      : 'border-[#DCE2EA] bg-white text-[#10141B] hover:border-[#94A3B8] dark:border-[#262E3B] dark:bg-[#0D1015] dark:text-[#F3F5F8]'
                  }`}
                >
                  <User className="h-5 w-5 text-[#14B881] dark:text-[#2EE6A6]" />
                  <div>
                    <div className="text-sm font-semibold">Personal Finance</div>
                    <div className="text-xs text-[#5C6675] dark:text-[#8E99AA]">
                      Safe-to-Spend, budgets, goals & renewals
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkspace('business')}
                  className={`flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition ${
                    workspace === 'business'
                      ? 'border-[#14B881] bg-emerald-500/10 text-[#10141B] dark:border-[#2EE6A6] dark:text-[#F3F5F8]'
                      : 'border-[#DCE2EA] bg-white text-[#10141B] hover:border-[#94A3B8] dark:border-[#262E3B] dark:bg-[#0D1015] dark:text-[#F3F5F8]'
                  }`}
                >
                  <Building2 className="h-5 w-5 text-[#14B881] dark:text-[#2EE6A6]" />
                  <div>
                    <div className="text-sm font-semibold">Business Finance</div>
                    <div className="text-xs text-[#5C6675] dark:text-[#8E99AA]">
                      Approvals, invoices, team roles & audit log
                    </div>
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#374151] dark:text-[#CBD5E1]">
                    Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                    className="w-full rounded-xl border border-[#D4DBE5] bg-white px-3 py-2.5 text-sm text-[#10141B] dark:border-[#2A3240] dark:bg-[#0D1015] dark:text-[#F3F5F8]"
                  >
                    <option value="en">English (INR)</option>
                    <option value="hi">हिन्दी (Hindi)</option>
                    <option value="gu">ગુજરાતી (Gujarati)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#374151] dark:text-[#CBD5E1]">
                    Appearance
                  </label>
                  <select
                    value={theme}
                    onChange={(e) => setTheme(e.target.value as ThemePreference)}
                    className="w-full rounded-xl border border-[#D4DBE5] bg-white px-3 py-2.5 text-sm text-[#10141B] dark:border-[#2A3240] dark:bg-[#0D1015] dark:text-[#F3F5F8]"
                  >
                    <option value="dark">Executive Dark</option>
                    <option value="light">Clean Light</option>
                    <option value="system">Match System</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setStartMode('demo')}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                    startMode === 'demo'
                      ? 'border-[#14B881] bg-emerald-500/10 text-[#10141B] dark:border-[#2EE6A6] dark:text-[#F3F5F8]'
                      : 'border-[#DCE2EA] text-[#4B5563] dark:border-[#262E3B] dark:text-[#9AA5B5]'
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
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                    startMode === 'blank'
                      ? 'border-[#14B881] bg-emerald-500/10 text-[#10141B] dark:border-[#2EE6A6] dark:text-[#F3F5F8]'
                      : 'border-[#DCE2EA] text-[#4B5563] dark:border-[#262E3B] dark:text-[#9AA5B5]'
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
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#10141B] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95 dark:bg-[#2EE6A6] dark:text-[#071510]"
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
