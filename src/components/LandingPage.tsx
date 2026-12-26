import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  ChevronDown,
  FileText,
  Landmark,
  Lock,
  PieChart,
  Repeat,
  ShieldCheck,
  Target,
  User,
  Wallet,
} from 'lucide-react';
import type { PlanId, WorkspaceMode } from '../domain/types';
import { PLAN_DEFINITIONS } from '../domain/entitlements';
import { formatINR } from '../domain/money';
import { useApp } from '../contexts/AppContext';
import { PaceLogo } from './PaceLogo';
import { LegalModal, type LegalDocKey } from './LegalModal';
import { AuthOnboardingModal } from './AuthOnboardingModal';

const FAQ_ITEMS = [
  {
    q: 'How is PACE different from a basic expense tracker?',
    a: 'PACE is built around forward-looking decisions: Safe-to-Spend daily guidance, dynamic carry-over budgets, zero-double-counting month-end forecasting (A + B + C), subscription renewal protection, accounts reconciliation, savings goals, downloadable PDF statements, and a dedicated Business workspace with role-based expense approvals.',
  },
  {
    q: 'Does PACE work for both personal finance and growing businesses?',
    a: 'Yes. Switch between Personal and Business workspaces from the top bar at any time. Transactions, accounts, budgets, search results, and financial reports stay strictly separated per workspace.',
  },
  {
    q: 'Where is my data stored in this preview release?',
    a: 'In this Demo-ready preview, all data is stored locally in your browser using versioned, schema-validated localStorage. You can export JSON backups, CSV files, and branded PDF reports at any time. Cloud multi-tenant PostgreSQL sync and SSO authentication are part of the production roadmap.',
  },
  {
    q: 'How does PACE prevent double-counting transfers, goals, and subscriptions?',
    a: 'Internal account transfers adjust account balances without inflating income or expenses. Savings goal contributions are tracked independently of ordinary spending. Marking a subscription paid creates one linked recurring expense and immediately removes that renewal from pending forecast commitments.',
  },
  {
    q: 'Are Hindi and Gujarati supported across the workspace?',
    a: 'Yes. Switch between English, Hindi (हिन्दी), and Gujarati (ગુજરાતી), plus Light/Dark/System themes and four text sizes directly from the persistent top bar.',
  },
];

export const LandingPage: React.FC = () => {
  const {
    state,
    safeToSpend,
    forecast,
    analytics,
    accountsOverview,
    businessSummary,
    monthlyBurnPaise,
    enterWorkspace,
    setPlanPreview,
    completeOnboarding,
  } = useApp();

  const [previewMode, setPreviewMode] = useState<WorkspaceMode>('personal');
  const [annualBilling, setAnnualBilling] = useState(true);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup' | 'onboarding'>('signin');

  // Contact / Enterprise enquiry form
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactType, setContactType] = useState<'personal_pro' | 'business' | 'enterprise'>('business');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.includes('@')) {
      setContactError('Please enter your name and a valid work or personal email.');
      return;
    }
    setContactError(null);
    setContactSubmitted(true);
  };

  const handlePlanCta = (planId: PlanId) => {
    if (planId === 'enterprise') {
      const el = document.getElementById('contact');
      el?.scrollIntoView({ behavior: 'smooth' });
      setContactType('enterprise');
      return;
    }
    setPlanPreview(planId);
    enterWorkspace(planId === 'business' ? 'business' : 'personal');
  };

  // Sparkline points from real 6-month trend
  const trendPoints = analytics.monthlyTrend;
  const maxTrendVal = Math.max(
    1,
    ...trendPoints.flatMap((p) => [p.incomePaise, p.expensePaise])
  );

  return (
    <div className="min-h-screen bg-[#0D0F12] text-[#F3F5F8] selection:bg-[#2EE6A6]/30 selection:text-[#E8FFF6]">
      {/* Compact 3-zone top bar */}
      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#0D0F12]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a href="#top" className="focus:outline-none">
            <PaceLogo size="md" />
          </a>

          <nav aria-label="Marketing navigation" className="hidden items-center gap-7 md:flex">
            <a
              href="#features"
              className="whitespace-nowrap text-sm font-medium text-[#A4B0C2] transition hover:text-white"
            >
              Features
            </a>
            <a
              href="#business"
              className="whitespace-nowrap text-sm font-medium text-[#A4B0C2] transition hover:text-white"
            >
              Business
            </a>
            <a
              href="#pricing"
              className="whitespace-nowrap text-sm font-medium text-[#A4B0C2] transition hover:text-white"
            >
              Pricing
            </a>
            <a
              href="#faq"
              className="whitespace-nowrap text-sm font-medium text-[#A4B0C2] transition hover:text-white"
            >
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAuthInitialMode('signin');
                setAuthModalOpen(true);
              }}
              className="hidden whitespace-nowrap shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold text-[#CBD5E1] transition hover:bg-white/6 hover:text-white sm:inline-flex"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => enterWorkspace('personal')}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#2EE6A6] px-4 py-2 text-sm font-bold text-[#071510] shadow-sm transition hover:bg-[#49EEB5]"
            >
              <span>Launch Live Demo</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section
        id="top"
        className="relative overflow-hidden border-b border-white/8"
        style={{
          background:
            'radial-gradient(ellipse 70% 55% at 50% -10%, rgba(20, 184, 129, 0.22), rgba(13, 15, 18, 0) 70%)',
        }}
      >
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8 lg:pb-24 lg:pt-16">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#2EE6A6]">
              Personal &amp; Business Financial Management · INR Native
            </p>
            <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.06]">
              Your money.{' '}
              <span className="text-[#2EE6A6]">Your momentum.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#A4B0C2] sm:text-lg">
              Understand your cash flow, control carry-over budgets, catch forgotten subscriptions
              before they charge, and run business expense approvals from one calm workspace.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={() => enterWorkspace('personal')}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-[#2EE6A6] px-6 py-3.5 text-sm font-bold text-[#071510] transition hover:bg-[#49EEB5]"
              >
                <span>Explore Live Demo</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => enterWorkspace('business')}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                <Building2 className="h-4 w-4 text-[#2EE6A6]" />
                <span>Open Business Workspace</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthInitialMode('onboarding');
                  setAuthModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-4 py-3.5 text-sm font-semibold text-[#A4B0C2] transition hover:text-white"
              >
                <span>Guided Setup</span>
              </button>
            </div>
          </div>

          {/* Interactive Live Product Showcase Stage (driven by real computed state) */}
          <div className="mt-12 rounded-2xl border border-white/10 bg-[#13171E]/95 p-4 shadow-2xl sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
              <div className="flex items-center gap-3">
                <PaceLogo size="sm" showWordmark />
                <span className="text-xs text-[#8E99AA]">
                  Live interactive preview · Real calculations from local workspace
                </span>
              </div>
              <div className="flex items-center gap-1 rounded-xl bg-[#0B0E13] p-1">
                <button
                  type="button"
                  onClick={() => setPreviewMode('personal')}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    previewMode === 'personal'
                      ? 'bg-[#2EE6A6] text-[#071510]'
                      : 'text-[#9AA5B5] hover:text-white'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Personal View</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('business')}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    previewMode === 'business'
                      ? 'bg-[#2EE6A6] text-[#071510]'
                      : 'text-[#9AA5B5] hover:text-white'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Business View</span>
                </button>
              </div>
            </div>

            {previewMode === 'personal' ? (
              <div className="mt-5 grid gap-4 lg:grid-cols-12">
                {/* Focal Safe-to-Spend panel */}
                <div className="rounded-xl border border-emerald-400/20 bg-gradient-to-br from-[#0F241D] via-[#121C1B] to-[#13171E] p-5 lg:col-span-5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#2EE6A6]">
                    Safe to Spend Today
                  </div>
                  <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-white sm:text-4xl">
                    {safeToSpend.dailyPaise !== null
                      ? formatINR(safeToSpend.dailyPaise)
                      : 'Set Budget'}
                    <span className="ml-1.5 text-sm font-normal text-[#9AA5B5]">/ day</span>
                  </div>
                  <p className="mt-2 text-xs text-[#A4B0C2]">
                    Cautious daily limit after unpaid renewals:{' '}
                    <span className="font-mono font-semibold text-white">
                      {safeToSpend.cautiousDailyPaise !== null
                        ? formatINR(safeToSpend.cautiousDailyPaise)
                        : '—'}
                    </span>{' '}
                    · {safeToSpend.daysLeftIncludingToday} days left in month
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
                    <div>
                      <div className="text-[11px] text-[#8E99AA]">Month-End Forecast</div>
                      <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-white">
                        {formatINR(forecast.projectedTotalPaise)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#8E99AA]">Monthly Sub Burn</div>
                      <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-white">
                        {formatINR(monthlyBurnPaise)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cash-flow 6M trend preview */}
                <div className="rounded-xl border border-white/8 bg-[#0E1218] p-5 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-[#8E99AA]">
                        6-Month Income vs Spending Flow
                      </div>
                      <div className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                        Net Worth {formatINR(accountsOverview.netWorthPaise)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => enterWorkspace('personal')}
                      className="whitespace-nowrap rounded-lg border border-white/12 px-3 py-1.5 text-xs font-semibold text-[#2EE6A6] transition hover:bg-white/5"
                    >
                      Open Full Workspace
                    </button>
                  </div>

                  <div className="mt-5 flex h-36 items-end gap-3">
                    {trendPoints.map((pt) => {
                      const incH = Math.max(8, Math.round((pt.incomePaise / maxTrendVal) * 100));
                      const expH = Math.max(8, Math.round((pt.expensePaise / maxTrendVal) * 100));
                      return (
                        <div key={pt.monthKey} className="flex flex-1 flex-col items-center gap-1.5">
                          <div className="flex h-28 w-full items-end justify-center gap-1.5">
                            <div
                              style={{ height: `${incH}%` }}
                              className="w-3 rounded-t bg-[#2EE6A6]/85 transition-all sm:w-4"
                              title={`Income: ${formatINR(pt.incomePaise)}`}
                            />
                            <div
                              style={{ height: `${expH}%` }}
                              className="w-3 rounded-t bg-slate-500/75 transition-all sm:w-4"
                              title={`Expense: ${formatINR(pt.expensePaise)}`}
                            />
                          </div>
                          <span className="font-mono text-[10px] text-[#8E99AA]">
                            {pt.monthKey.slice(5)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-emerald-400/20 bg-[#0F241D]/60 p-4">
                  <div className="text-xs text-[#9AA5B5]">Organization</div>
                  <div className="mt-1 font-display text-lg font-bold text-white">
                    {state.business.organizationName}
                  </div>
                  <div className="mt-1 text-xs text-[#2EE6A6]">
                    {state.business.teamMembers.length} active seats · RBAC enabled
                  </div>
                </div>
                <div className="rounded-xl border border-white/8 bg-[#0E1218] p-4">
                  <div className="text-xs text-[#9AA5B5]">Open Receivables</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#2EE6A6]">
                    {formatINR(businessSummary.totalReceivablesOpenPaise)}
                  </div>
                  <div className="mt-1 text-xs text-[#8E99AA]">
                    {businessSummary.overdueInvoiceCount} overdue invoice(s)
                  </div>
                </div>
                <div className="rounded-xl border border-white/8 bg-[#0E1218] p-4">
                  <div className="text-xs text-[#9AA5B5]">Pending Approvals</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-300">
                    {businessSummary.pendingApprovalCount}
                  </div>
                  <div className="mt-1 font-mono text-xs text-[#8E99AA]">
                    {formatINR(businessSummary.pendingApprovalTotalPaise)} awaiting review
                  </div>
                </div>
                <div className="flex flex-col justify-between rounded-xl border border-white/8 bg-[#0E1218] p-4">
                  <div>
                    <div className="text-xs text-[#9AA5B5]">Immutable Audit Log</div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
                      {state.business.auditLog.length} events
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => enterWorkspace('business')}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#2EE6A6] hover:underline"
                  >
                    <span>Review Approvals Now</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CORE CAPABILITIES BENTO */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2EE6A6]">
            Engineered Financial Clarity
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Every rupee accounted for, before you spend it.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A4B0C2] sm:text-base">
            Built with exact integer paise math, Asia/Kolkata date-only arithmetic, and derived
            carry-over ledgers that never drift out of sync.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Wallet,
              title: 'Safe-to-Spend & Carry-Over Budgets',
              desc: 'Dynamic opening and closing carry-over across every month from your earliest transaction, with 80% warnings and cautious daily limits.',
            },
            {
              icon: Repeat,
              title: 'Subscription Renewal Protection',
              desc: '7-day renewal radar, overdue alerts, original billing-day preservation across Feb 28/29, and one-click Mark Paid without double-counting.',
            },
            {
              icon: Landmark,
              title: 'Accounts, Transfers & Reconciliation',
              desc: 'Track bank accounts, cash wallets, and credit cards. Record transfers without inflating expenses and compare against statement balances.',
            },
            {
              icon: Target,
              title: 'Savings Goals & Pace Tracking',
              desc: 'Fund emergency reserves and major milestones separately from ordinary spending with live progress bars and estimated completion dates.',
            },
            {
              icon: PieChart,
              title: 'Interactive Analytics & Month-End Forecast',
              desc: 'Date-range cash flow trends (30D–12M), anomaly detection, and A + B + C month-end projections separating variable and recurring burn.',
            },
            {
              icon: FileText,
              title: 'Branded PDF Statements & CSV Tools',
              desc: 'Generate downloadable executive PDF financial summaries, RFC-4180 CSV imports with duplicate protection, and full JSON backups.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/8 bg-[#13171E] p-6 transition hover:border-[#2EE6A6]/35"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F241D] text-[#2EE6A6]">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9AA5B5]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PERSONAL VS BUSINESS USE-CASE SECTION */}
      <section id="business" className="border-y border-white/8 bg-[#10141B]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#151A22] p-7">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2EE6A6]">
                  <User className="h-4 w-4" />
                  <span>For Individuals &amp; Households</span>
                </div>
                <h3 className="mt-3 font-display text-2xl font-bold text-white">
                  Proactive personal money control
                </h3>
                <p className="mt-2 text-sm text-[#A4B0C2]">
                  Know what you can spend today, eliminate forgotten renewals, and stay ahead of
                  every bill and savings target.
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-[#CBD5E1]">
                  {[
                    'Safe-to-Spend standard & cautious daily guidance',
                    'Multi-account net worth & statement reconciliation',
                    'Upcoming bills, calendar view, and savings milestones',
                    'English, Hindi (हिन्दी), and Gujarati (ગુજરાતી) UI',
                  ].map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2EE6A6]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => enterWorkspace('personal')}
                className="mt-8 inline-flex w-fit items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0D0F12] transition hover:bg-[#E8FFF6]"
              >
                <span>Open Personal Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#2EE6A6]/30 bg-gradient-to-br from-[#0F241D] via-[#131B20] to-[#151A22] p-7">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2EE6A6]">
                  <Building2 className="h-4 w-4" />
                  <span>For Startups, SMBs &amp; Finance Teams</span>
                </div>
                <h3 className="mt-3 font-display text-2xl font-bold text-white">
                  Governance-ready business operations
                </h3>
                <p className="mt-2 text-sm text-[#B4C6BF]">
                  Run company cash flow in a clean workspace separate from personal accounts — with
                  role-based approvals, invoicing, and audit history.
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-[#D8EBE3]">
                  {[
                    'Role-based expense approvals (blocks self-approval)',
                    'Payables & receivables invoices + customers & vendors',
                    'Immutable audit history on every approval & settlement',
                    'Instant workspace switcher & executive PDF reporting',
                  ].map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2EE6A6]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => enterWorkspace('business')}
                className="mt-8 inline-flex w-fit items-center gap-2 rounded-xl bg-[#2EE6A6] px-5 py-3 text-sm font-bold text-[#071510] transition hover:bg-[#49EEB5]"
              >
                <span>Open Business Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FREEMIUM PRICING */}
      <section id="pricing" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2EE6A6]">
              Transparent Freemium Packaging
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Start free. Upgrade as your finances grow.
            </h2>
            <p className="mt-2 text-sm text-[#9AA5B5]">
              Preview any tier&apos;s entitlements inside the local demo — no payment card required.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#13171E] p-1">
            <button
              type="button"
              onClick={() => setAnnualBilling(false)}
              className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                !annualBilling ? 'bg-[#2EE6A6] text-[#071510]' : 'text-[#9AA5B5] hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnualBilling(true)}
              className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                annualBilling ? 'bg-[#2EE6A6] text-[#071510]' : 'text-[#9AA5B5] hover:text-white'
              }`}
            >
              Annual (Save ~16%)
            </button>
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {(['free', 'personal_pro', 'business', 'enterprise'] as PlanId[]).map((planId) => {
            const plan = PLAN_DEFINITIONS[planId];
            const isFeatured = planId === 'business';
            const displayPrice =
              plan.monthlyPriceInr === null
                ? 'Custom'
                : plan.monthlyPriceInr === 0
                  ? '₹0'
                  : annualBilling && plan.yearlyPriceInr !== null
                    ? `₹${Math.round(plan.yearlyPriceInr / 12).toLocaleString('en-IN')}`
                    : `₹${plan.monthlyPriceInr.toLocaleString('en-IN')}`;

            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-2xl border p-6 ${
                  isFeatured
                    ? 'border-[#2EE6A6]/50 bg-[#111D1A]'
                    : 'border-white/10 bg-[#13171E]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-white">{plan.name}</h3>
                    {isFeatured && (
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2EE6A6]">
                        Most Complete
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#9AA5B5]">{plan.tagline}</p>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="font-mono text-3xl font-bold tabular-nums text-white">
                      {displayPrice}
                    </span>
                    {plan.monthlyPriceInr !== null && plan.monthlyPriceInr > 0 && (
                      <span className="text-xs text-[#8E99AA]">/ month</span>
                    )}
                  </div>

                  <ul className="mt-6 space-y-2.5 text-xs text-[#CBD5E1]">
                    {plan.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2EE6A6]" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlanCta(plan.id)}
                  className={`mt-7 w-full whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                    isFeatured
                      ? 'bg-[#2EE6A6] text-[#071510] hover:bg-[#49EEB5]'
                      : 'border border-white/15 bg-white/5 text-white hover:bg-white/12'
                  }`}
                >
                  {plan.id === 'enterprise'
                    ? 'Contact Enterprise Sales'
                    : `Preview ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECURITY & HONEST ARCHITECTURE DISCLOSURE */}
      <section className="border-y border-white/8 bg-[#10141B]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2EE6A6]">
                <ShieldCheck className="h-4 w-4" />
                <span>Security, Privacy &amp; Architectural Honesty</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                Built with engineering discipline — never fake claims.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A4B0C2]">
                This release is a <strong>Demo-ready frontend platform</strong> backed by versioned,
                schema-validated browser storage with non-destructive corruption recovery. Nothing
                leaves your device. When deployed for production teams, PACE is architected with a
                clean repository boundary ready for PostgreSQL tenant isolation, OIDC/SAML SSO,
                MFA, and server-enforced audit logs.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">
              <div className="rounded-xl border border-white/8 bg-[#151A22] p-4">
                <Lock className="h-5 w-5 text-[#2EE6A6]" />
                <div className="mt-2 text-sm font-semibold text-white">Local-First Privacy</div>
                <p className="mt-1 text-xs text-[#9AA5B5]">
                  Zero hidden trackers, zero silent overwrites, instant JSON/CSV/PDF portability.
                </p>
              </div>
              <div className="rounded-xl border border-white/8 bg-[#151A22] p-4">
                <ShieldCheck className="h-5 w-5 text-[#2EE6A6]" />
                <div className="mt-2 text-sm font-semibold text-white">Separation of Duties</div>
                <p className="mt-1 text-xs text-[#9AA5B5]">
                  Business approval engine blocks self-approvals and logs every decision.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + CONTACT / WAITLIST */}
      <section id="faq" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2EE6A6]">
              Frequently Asked Questions
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white">
              Straight answers on how PACE works.
            </h2>

            <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.q} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-white hover:text-[#2EE6A6]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#8E99AA] transition-transform ${
                          isOpen ? 'rotate-180 text-[#2EE6A6]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-sm leading-relaxed text-[#9AA5B5]">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div
            id="contact"
            className="rounded-2xl border border-white/10 bg-[#13171E] p-6 lg:col-span-5"
          >
            <h3 className="font-display text-xl font-bold text-white">
              Request Cloud Access or Enterprise Demo
            </h3>
            <p className="mt-1.5 text-xs text-[#9AA5B5]">
              Interested in hosted multi-user teams, SSO, or custom ERP workflows? Leave your
              details below (stored locally for preview confirmation).
            </p>

            {contactSubmitted ? (
              <div className="mt-6 rounded-xl border border-[#2EE6A6]/30 bg-[#0F241D] p-5 text-sm text-[#D8FFF0]">
                <div className="font-semibold text-[#2EE6A6]">Enquiry recorded (Demo Preview)</div>
                <p className="mt-1.5 text-xs text-[#B4C6BF]">
                  Thank you, {contactName}. In this static frontend preview, no external email is
                  dispatched — you can jump straight into the live workspace right now.
                </p>
                <button
                  type="button"
                  onClick={() => enterWorkspace(contactType === 'personal_pro' ? 'personal' : 'business')}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-4 py-2 text-xs font-bold text-[#071510]"
                >
                  <span>Open Live Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="mb-1 block text-xs font-semibold text-[#CBD5E1]"
                  >
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Priya Nair"
                    className="w-full rounded-xl border border-white/12 bg-[#0B0E13] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#2EE6A6]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-email"
                    className="mb-1 block text-xs font-semibold text-[#CBD5E1]"
                  >
                    Work or Personal Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="priya@company.in"
                    className="w-full rounded-xl border border-white/12 bg-[#0B0E13] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#2EE6A6]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-tier"
                    className="mb-1 block text-xs font-semibold text-[#CBD5E1]"
                  >
                    Plan Interest
                  </label>
                  <select
                    id="contact-tier"
                    value={contactType}
                    onChange={(e) =>
                      setContactType(e.target.value as 'personal_pro' | 'business' | 'enterprise')
                    }
                    className="w-full rounded-xl border border-white/12 bg-[#0B0E13] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#2EE6A6]"
                  >
                    <option value="personal_pro">Personal Pro</option>
                    <option value="business">Business Team</option>
                    <option value="enterprise">Enterprise / Custom Governance</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="contact-msg"
                    className="mb-1 block text-xs font-semibold text-[#CBD5E1]"
                  >
                    Notes (Optional)
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={3}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Team size, reporting needs, or workflow goals..."
                    className="w-full rounded-xl border border-white/12 bg-[#0B0E13] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#2EE6A6]"
                  />
                </div>
                {contactError && <p className="text-xs text-rose-400">{contactError}</p>}
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#2EE6A6] px-4 py-3 text-sm font-bold text-[#071510] transition hover:bg-[#49EEB5]"
                >
                  Request Early Cloud Access
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* STRUCTURED FOOTER WITH DRAFT LEGAL PAGES */}
      <footer className="border-t border-white/10 bg-[#0A0C0F]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row">
            <div className="max-w-xs">
              <PaceLogo size="md" showTagline />
              <p className="mt-3 text-xs leading-relaxed text-[#8E99AA]">
                Personal &amp; business financial clarity engineered for proactive cash-flow
                control. Demo-ready local preview.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-white">
                  Product
                </div>
                <ul className="mt-3 space-y-2 text-xs text-[#8E99AA]">
                  <li>
                    <button
                      type="button"
                      onClick={() => enterWorkspace('personal')}
                      className="hover:text-[#2EE6A6]"
                    >
                      Personal Workspace
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => enterWorkspace('business')}
                      className="hover:text-[#2EE6A6]"
                    >
                      Business Workspace
                    </button>
                  </li>
                  <li>
                    <a href="#pricing" className="hover:text-[#2EE6A6]">
                      Pricing
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-white">
                  Legal (Drafts)
                </div>
                <ul className="mt-3 space-y-2 text-xs text-[#8E99AA]">
                  {(
                    [
                      ['privacy', 'Privacy Policy'],
                      ['terms', 'Terms of Service'],
                      ['cookies', 'Cookie Policy'],
                      ['retention', 'Data Retention'],
                    ] as Array<[LegalDocKey, string]>
                  ).map(([key, label]) => (
                    <li key={key}>
                      <button
                        type="button"
                        onClick={() => setLegalDoc(key)}
                        className="hover:text-[#2EE6A6]"
                      >
                        {label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-white">
                  Trust
                </div>
                <ul className="mt-3 space-y-2 text-xs text-[#8E99AA]">
                  <li>
                    <button
                      type="button"
                      onClick={() => setLegalDoc('security')}
                      className="hover:text-[#2EE6A6]"
                    >
                      Security Overview
                    </button>
                  </li>
                  <li>
                    <a href="#faq" className="hover:text-[#2EE6A6]">
                      FAQ
                    </a>
                  </li>
                  <li>
                    <a href="#contact" className="hover:text-[#2EE6A6]">
                      Contact Sales
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-6 text-xs text-[#6B7688]">
            <span>© {new Date().getFullYear()} PACE Financial Platform. All rights reserved.</span>
            <span>Demo-ready Local Preview · No real payments or cloud credentials collected</span>
          </div>
        </div>
      </footer>

      <LegalModal docKey={legalDoc} onClose={() => setLegalDoc(null)} onSelectDoc={setLegalDoc} />
      <AuthOnboardingModal
        open={authModalOpen}
        initialMode={authInitialMode}
        currentLanguage={state.preferences.language}
        currentTheme={state.preferences.theme}
        onClose={() => setAuthModalOpen(false)}
        onComplete={(opts) => {
          setAuthModalOpen(false);
          completeOnboarding(opts);
        }}
      />
    </div>
  );
};
