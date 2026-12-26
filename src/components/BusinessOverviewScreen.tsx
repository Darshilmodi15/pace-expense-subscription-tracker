import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  FileDown,
  FileText,
  Landmark,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatINR } from '../domain/money';
import { formatDisplayDate } from '../domain/dates';
import { ROLE_LABELS } from '../domain/business';
import { checkEntitlement } from '../domain/entitlements';
import { translateCategory } from '../i18n/translations';

export const BusinessOverviewScreen: React.FC = () => {
  const {
    state,
    today,
    scopedTransactions,
    analytics,
    accountsOverview,
    businessSummary,
    setActiveScreen,
    setActiveBusinessActor,
    openQuickAdd,
    pushToast,
  } = useApp();

  const lang = state.preferences.language;
  const biz = state.business;
  const activeActor =
    biz.teamMembers.find((m) => m.id === biz.activeActorMemberId) ?? biz.teamMembers[0];

  const [pdfBusy, setPdfBusy] = useState(false);
  const pdfEntitlement = checkEntitlement(state.planId, 'pdf_reports');

  const recentBizTxs = [...scopedTransactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  const pendingApprovals = biz.expenseRequests.filter((r) => r.status === 'pending').slice(0, 4);

  const handleDownloadPdf = async () => {
    if (!pdfEntitlement.allowed) {
      pushToast({
        message: 'PDF export requires Personal Pro or higher. Switch plan preview in Settings.',
        tone: 'warning',
      });
      return;
    }
    setPdfBusy(true);
    try {
      const { downloadFinancialPdfReport } = await import('../domain/pdfReport');
      const res = downloadFinancialPdfReport(state, today, 'business');
      pushToast({ message: `Downloaded ${res.filename}`, tone: 'success' });
    } catch {
      pushToast({ message: 'Could not generate business PDF report.', tone: 'error' });
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Active Organization Role Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
            <Building2 className="w-4 h-4" aria-hidden="true" />
            <span>Business Workspace · {biz.organizationName}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Business Financial Overview
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            Operating cash flow, open receivables &amp; payables, team approvals, and audit readiness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor="biz-overview-actor"
              className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap"
            >
              Acting as:
            </label>
            <select
              id="biz-overview-actor"
              value={activeActor?.id ?? ''}
              onChange={(e) => setActiveBusinessActor(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#232F46] text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
            >
              {biz.teamMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({ROLE_LABELS[m.role]})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={pdfBusy}
            onClick={handleDownloadPdf}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-xs disabled:opacity-50"
          >
            {pdfEntitlement.allowed ? (
              <FileDown className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Lock className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{pdfBusy ? 'Generating PDF…' : 'Download Business PDF'}</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div>
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Monthly Revenue
          </div>
          <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#047857] dark:text-[#34D399] monetary-value">
            {formatINR(analytics.totalIncomePaise, { lang })}
          </div>
          <div className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Business workspace inflows
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Operating Spend
          </div>
          <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
            {formatINR(analytics.totalExpensePaise, { lang })}
          </div>
          <div className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Approved &amp; recorded expenses
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Net Operating Cash Flow
          </div>
          <div
            className={`mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums monetary-value ${
              analytics.netSavingsPaise < 0
                ? 'text-[#BE123C] dark:text-[#FB7185]'
                : 'text-[#047857] dark:text-[#34D399]'
            }`}
          >
            {formatINR(analytics.netSavingsPaise, { lang, showSign: true })}
          </div>
          <div className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {analytics.savingsRatePercent !== null
              ? `${analytics.savingsRatePercent}% operating margin`
              : 'No revenue logged this month'}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Treasury Net Balance
          </div>
          <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#4338CA] dark:text-[#A5B4FC] monetary-value">
            {formatINR(accountsOverview.netWorthPaise, { lang })}
          </div>
          <div className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Across {accountsOverview.summaries.length} business accounts
          </div>
        </div>
      </section>

      {/* Secondary Operations Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              <span>Open Receivables &amp; Payables</span>
              <FileText className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
            </div>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B] dark:text-[#94A3B8]">Receivables (AR)</span>
                <span className="font-mono font-semibold tabular-nums text-[#047857] dark:text-[#34D399] monetary-value">
                  {formatINR(businessSummary.totalReceivablesOpenPaise, { lang })}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B] dark:text-[#94A3B8]">Payables (AP)</span>
                <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                  {formatINR(businessSummary.totalPayablesOpenPaise, { lang })}
                </span>
              </div>
              {businessSummary.overdueInvoiceCount > 0 && (
                <div className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
                  {businessSummary.overdueInvoiceCount} overdue invoice
                  {businessSummary.overdueInvoiceCount > 1 ? 's' : ''} requiring attention
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('business_invoices')}
            className="mt-4 pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B] text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline flex items-center justify-between cursor-pointer"
          >
            <span>Manage Invoices &amp; Contacts</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </section>

        <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              <span>Expense Approvals Queue</span>
              <ClipboardCheck
                className={`w-4 h-4 ${
                  businessSummary.pendingApprovalCount > 0
                    ? 'text-[#B45309] dark:text-[#FBBF24]'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
                aria-hidden="true"
              />
            </div>
            <div className="mt-3 font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
              {businessSummary.pendingApprovalCount} Pending
            </div>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums monetary-value">
              Total awaiting review: {formatINR(businessSummary.pendingApprovalTotalPaise, { lang })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('business_approvals')}
            className="mt-4 pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B] text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline flex items-center justify-between cursor-pointer"
          >
            <span>Review Approvals</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </section>

        <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              <span>Team &amp; Audit Controls</span>
              <ShieldCheck className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-center gap-4">
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {biz.teamMembers.length}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Members</div>
              </div>
              <div className="h-8 w-px bg-[#E6E4DD] dark:bg-[#1E293B]" />
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {biz.auditLog.length}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Audit events</div>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('business_team')}
            className="mt-4 pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B] text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline flex items-center justify-between cursor-pointer"
          >
            <span>Manage Team &amp; Audit Log</span>
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </section>
      </div>

      {/* Bottom Split: Pending Approvals + Recent Business Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E6E4DD] dark:border-[#1E293B]">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Pending Expense Approvals
            </h2>
            <button
              type="button"
              onClick={() => setActiveScreen('business_approvals')}
              className="text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
            >
              Open queue
            </button>
          </div>
          {pendingApprovals.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
              All submitted team expenses have been reviewed.
            </p>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]">
              {pendingApprovals.map((req) => {
                const submitter = biz.teamMembers.find((m) => m.id === req.submittedByMemberId);
                return (
                  <li key={req.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate text-[#0F172A] dark:text-[#F8FAFC]">
                        {req.vendorName}
                      </div>
                      <div className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                        {submitter?.name ?? 'Team member'} · {req.department} ·{' '}
                        {formatDisplayDate(req.date, lang, 'short')}
                      </div>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums whitespace-nowrap text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                      {formatINR(req.amountPaise, { lang })}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="lg:col-span-7 pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E6E4DD] dark:border-[#1E293B]">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Recent Business Ledger Entries
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => openQuickAdd(null)}
                className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
              >
                + Record entry
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen('transactions')}
                className="text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
              >
                View ledger
              </button>
            </div>
          </div>

          {recentBizTxs.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                No business transactions recorded yet.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]">
              {recentBizTxs.map((tx) => (
                <li key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate text-[#0F172A] dark:text-[#F8FAFC]">
                      {tx.note || translateCategory(lang, tx.category)}
                    </div>
                    <div className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1.5">
                      <span>{translateCategory(lang, tx.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDisplayDate(tx.date, lang, 'short')}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap monetary-value ${
                      tx.type === 'income'
                        ? 'text-[#047857] dark:text-[#34D399]'
                        : tx.type === 'transfer'
                          ? 'text-[#0EA5E9] dark:text-[#38BDF8]'
                          : 'text-[#0F172A] dark:text-[#F8FAFC]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄ ' : '-'}
                    {formatINR(tx.amountPaise, { lang })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Business Accounts Strip */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E6E4DD] dark:border-[#1E293B]">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC]">
            <Landmark className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
            <span>Business Treasury Accounts</span>
          </h2>
          <button
            type="button"
            onClick={() => setActiveScreen('accounts')}
            className="text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
          >
            Reconcile &amp; transfer
          </button>
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {accountsOverview.summaries.map((item) => (
            <div
              key={item.account.id}
              className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46]"
            >
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {item.account.institution}
              </div>
              <div className="mt-0.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {item.account.name}
              </div>
              <div
                className={`mt-2 font-mono text-lg font-bold tabular-nums monetary-value ${
                  item.currentBalancePaise < 0
                    ? 'text-[#BE123C] dark:text-[#FB7185]'
                    : 'text-[#0F172A] dark:text-[#F8FAFC]'
                }`}
              >
                {formatINR(item.currentBalancePaise, { lang })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
