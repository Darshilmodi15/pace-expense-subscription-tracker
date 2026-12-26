import React from 'react';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  FileDown,
  FileText,
  Landmark,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatINR } from '../domain/money';
import { formatDisplayDate } from '../domain/dates';
import { downloadFinancialPdfReport } from '../domain/pdfReport';
import { ROLE_LABELS } from '../domain/business';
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

  const recentBizTxs = [...scopedTransactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  const pendingApprovals = biz.expenseRequests.filter((r) => r.status === 'pending').slice(0, 4);

  const handleDownloadPdf = () => {
    const res = downloadFinancialPdfReport(state, today, 'business');
    pushToast({ message: `Downloaded ${res.filename}`, tone: 'success' });
  };

  return (
    <div className="space-y-6">
      {/* Header + Active Organization Role Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6]">
            <Building2 className="w-4 h-4" aria-hidden="true" />
            <span>Business Workspace · {biz.organizationName}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Business Financial Overview
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
            Operating cash flow, open receivables &amp; payables, team approvals, and audit readiness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor="biz-overview-actor"
              className="text-xs font-medium text-[#6B7280] dark:text-[#848E9F] whitespace-nowrap"
            >
              Acting as:
            </label>
            <select
              id="biz-overview-actor"
              value={activeActor?.id ?? ''}
              onChange={(e) => setActiveBusinessActor(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#2C323E] text-xs sm:text-sm font-medium"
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
            onClick={handleDownloadPdf}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <FileDown className="w-4 h-4" aria-hidden="true" />
            <span>Download Business PDF</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div>
          <div className="text-xs font-medium text-[#6B7280] dark:text-[#848E9F]">
            Monthly Revenue
          </div>
          <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#0A875D] dark:text-[#2EE6A6]">
            {formatINR(analytics.totalIncomePaise, { lang })}
          </div>
          <div className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F]">
            Business workspace inflows
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-[#6B7280] dark:text-[#848E9F]">
            Operating Spend
          </div>
          <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums">
            {formatINR(analytics.totalExpensePaise, { lang })}
          </div>
          <div className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F]">
            Approved &amp; recorded expenses
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-[#6B7280] dark:text-[#848E9F]">
            Net Operating Cash Flow
          </div>
          <div
            className={`mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums ${
              analytics.netSavingsPaise < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-[#0A875D] dark:text-[#2EE6A6]'
            }`}
          >
            {formatINR(analytics.netSavingsPaise, { lang, showSign: true })}
          </div>
          <div className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F]">
            {analytics.savingsRatePercent !== null
              ? `${analytics.savingsRatePercent}% operating margin`
              : 'No revenue logged this month'}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-[#6B7280] dark:text-[#848E9F]">
            Treasury Net Balance
          </div>
          <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums">
            {formatINR(accountsOverview.netWorthPaise, { lang })}
          </div>
          <div className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F]">
            Across {accountsOverview.summaries.length} business accounts
          </div>
        </div>
      </section>

      {/* Secondary Operations Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#4B5563] dark:text-[#9AA3B2]">
              <span>Open Receivables &amp; Payables</span>
              <FileText className="w-4 h-4 text-[#0A875D] dark:text-[#2EE6A6]" aria-hidden="true" />
            </div>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280] dark:text-[#848E9F]">Receivables (AR)</span>
                <span className="font-mono font-semibold tabular-nums text-[#0A875D] dark:text-[#2EE6A6]">
                  {formatINR(businessSummary.totalReceivablesOpenPaise, { lang })}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280] dark:text-[#848E9F]">Payables (AP)</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatINR(businessSummary.totalPayablesOpenPaise, { lang })}
                </span>
              </div>
              {businessSummary.overdueInvoiceCount > 0 && (
                <div className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {businessSummary.overdueInvoiceCount} overdue invoice
                  {businessSummary.overdueInvoiceCount > 1 ? 's' : ''} requiring attention
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('business_invoices')}
            className="mt-4 pt-3 border-t border-[#E4E7EC] dark:border-[#252A34] text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6] hover:underline flex items-center justify-between cursor-pointer"
          >
            <span>Manage Invoices &amp; Contacts</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#4B5563] dark:text-[#9AA3B2]">
              <span>Expense Approvals Queue</span>
              <ClipboardCheck
                className={`w-4 h-4 ${
                  businessSummary.pendingApprovalCount > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-[#6B7280] dark:text-[#848E9F]'
                }`}
                aria-hidden="true"
              />
            </div>
            <div className="mt-3 font-mono text-2xl font-bold tabular-nums">
              {businessSummary.pendingApprovalCount} Pending
            </div>
            <p className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F] font-mono tabular-nums">
              Total awaiting review: {formatINR(businessSummary.pendingApprovalTotalPaise, { lang })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('business_approvals')}
            className="mt-4 pt-3 border-t border-[#E4E7EC] dark:border-[#252A34] text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6] hover:underline flex items-center justify-between cursor-pointer"
          >
            <span>Review Approvals</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#4B5563] dark:text-[#9AA3B2]">
              <span>Team &amp; Audit Controls</span>
              <ShieldCheck className="w-4 h-4 text-[#0A875D] dark:text-[#2EE6A6]" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-center gap-4">
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums">
                  {biz.teamMembers.length}
                </div>
                <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Members</div>
              </div>
              <div className="h-8 w-px bg-[#E4E7EC] dark:bg-[#252A34]" />
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums">
                  {biz.auditLog.length}
                </div>
                <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Audit events</div>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('business_team')}
            className="mt-4 pt-3 border-t border-[#E4E7EC] dark:border-[#252A34] text-xs font-semibold text-[#0A875D] dark:text-[#2EE6A6] hover:underline flex items-center justify-between cursor-pointer"
          >
            <span>Manage Team &amp; Audit Log</span>
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </section>
      </div>

      {/* Bottom Split: Pending Approvals + Recent Business Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4E7EC] dark:border-[#252A34]">
            <h2 className="text-sm font-semibold">Pending Expense Approvals</h2>
            <button
              type="button"
              onClick={() => setActiveScreen('business_approvals')}
              className="text-xs font-medium text-[#0A875D] dark:text-[#2EE6A6] hover:underline cursor-pointer"
            >
              Open queue
            </button>
          </div>
          {pendingApprovals.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6B7280] dark:text-[#848E9F]">
              All submitted team expenses have been reviewed.
            </p>
          ) : (
            <ul className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]">
              {pendingApprovals.map((req) => {
                const submitter = biz.teamMembers.find((m) => m.id === req.submittedByMemberId);
                return (
                  <li key={req.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{req.vendorName}</div>
                      <div className="text-xs text-[#6B7280] dark:text-[#848E9F] truncate">
                        {submitter?.name ?? 'Team member'} · {req.department} ·{' '}
                        {formatDisplayDate(req.date, lang, 'short')}
                      </div>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums whitespace-nowrap">
                      {formatINR(req.amountPaise, { lang })}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4E7EC] dark:border-[#252A34]">
            <h2 className="text-sm font-semibold">Recent Business Ledger Entries</h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => openQuickAdd(null)}
                className="text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] hover:text-[#10141B] dark:hover:text-[#F3F5F8] cursor-pointer"
              >
                + Record entry
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen('transactions')}
                className="text-xs font-medium text-[#0A875D] dark:text-[#2EE6A6] hover:underline cursor-pointer"
              >
                View ledger
              </button>
            </div>
          </div>

          {recentBizTxs.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#6B7280] dark:text-[#848E9F]">
                No business transactions recorded yet.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]">
              {recentBizTxs.map((tx) => (
                <li key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">
                      {tx.note || translateCategory(lang, tx.category)}
                    </div>
                    <div className="mt-0.5 text-xs text-[#6B7280] dark:text-[#848E9F] flex items-center gap-1.5">
                      <span>{translateCategory(lang, tx.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDisplayDate(tx.date, lang, 'short')}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                      tx.type === 'income'
                        ? 'text-[#0A875D] dark:text-[#2EE6A6]'
                        : 'text-[#10141B] dark:text-[#F3F5F8]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatINR(tx.amountPaise, { lang })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Business Accounts Strip */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4E7EC] dark:border-[#252A34]">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2">
            <Landmark className="w-4 h-4 text-[#0A875D] dark:text-[#2EE6A6]" aria-hidden="true" />
            <span>Business Treasury Accounts</span>
          </h2>
          <button
            type="button"
            onClick={() => setActiveScreen('accounts')}
            className="text-xs font-medium text-[#0A875D] dark:text-[#2EE6A6] hover:underline cursor-pointer"
          >
            Reconcile &amp; transfer
          </button>
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {accountsOverview.summaries.map((item) => (
            <div
              key={item.account.id}
              className="p-4 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#252A34]"
            >
              <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                {item.account.institution}
              </div>
              <div className="mt-0.5 text-sm font-semibold">{item.account.name}</div>
              <div className="mt-2 font-mono text-lg font-bold tabular-nums">
                {formatINR(item.currentBalancePaise, { lang })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
