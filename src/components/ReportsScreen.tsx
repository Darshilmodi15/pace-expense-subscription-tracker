import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Lock, ShieldCheck } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../domain/types';
import { exportSubscriptionsToCsv, exportTransactionsToCsv } from '../domain/csv';
import { serializeBackupJson } from '../storage/storage';
import { formatMonthLabel } from '../domain/dates';
import { formatINR } from '../domain/money';
import { checkEntitlement } from '../domain/entitlements';
import { downloadTextFile } from '../utils/download';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';

export const ReportsScreen: React.FC = () => {
  const {
    state,
    today,
    workspaceMode,
    scopedTransactions,
    analytics,
    budgetsSummary,
    accountsOverview,
    pushToast,
    setPlanPreview,
    t,
  } = useApp();
  const lang = state.preferences.language;
  const [pdfBusy, setPdfBusy] = useState(false);

  const pdfEntitlement = checkEntitlement(state.planId, 'pdf_reports');

  // Build preview strictly from live derived context models (no static jsPDF import!)
  const budgetRows = useMemo(
    () =>
      EXPENSE_CATEGORIES.map((cat) => {
        const ev = budgetsSummary.categories[cat];
        return {
          category: cat,
          availablePaise: ev.availableBudgetPaise,
          spentPaise: ev.spentPaise,
          status: ev.status,
        };
      }),
    [budgetsSummary]
  );

  const handleDownloadPdf = async () => {
    if (!pdfEntitlement.allowed) {
      pushToast({
        message: 'PDF export requires Personal Pro or higher. Switch preview tier to test it.',
        tone: 'warning',
      });
      return;
    }
    setPdfBusy(true);
    try {
      const { downloadFinancialPdfReport } = await import('../domain/pdfReport');
      const { filename } = downloadFinancialPdfReport(state, today, workspaceMode);
      pushToast({ message: `Downloaded ${filename}`, tone: 'success' });
    } catch {
      pushToast({ message: 'Could not generate PDF statement.', tone: 'error' });
    } finally {
      setPdfBusy(false);
    }
  };

  const handleDownloadTxCsv = () => {
    const csv = exportTransactionsToCsv(scopedTransactions, { excludeTransfers: true });
    downloadTextFile(
      `pace-${workspaceMode}-transactions-${today}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    pushToast({ message: 'Transactions CSV downloaded.', tone: 'success' });
  };

  const handleDownloadSubCsv = () => {
    const csv = exportSubscriptionsToCsv(state.subscriptions);
    downloadTextFile(`pace-subscriptions-${today}.csv`, csv, 'text/csv;charset=utf-8');
    pushToast({ message: 'Subscriptions CSV downloaded.', tone: 'success' });
  };

  const handleDownloadBackup = () => {
    const json = serializeBackupJson(state);
    downloadTextFile(`pace-full-backup-${today}.json`, json, 'application/json;charset=utf-8');
    pushToast({ message: 'Full JSON backup downloaded.', tone: 'success' });
  };

  const workspaceTitle =
    workspaceMode === 'business'
      ? `${state.business.organizationName} — Business Statement`
      : `${state.profile.name} — Personal Financial Statement`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {t('reportsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            {t('reportsSubtitle')}
          </p>
        </div>

        <button
          type="button"
          disabled={pdfBusy}
          onClick={handleDownloadPdf}
          className="min-h-[42px] px-5 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-xs disabled:opacity-50"
        >
          {pdfEntitlement.allowed ? (
            <Download className="w-4 h-4" />
          ) : (
            <Lock className="w-4 h-4" />
          )}
          <span>{pdfBusy ? 'Generating PDF…' : 'Download PDF Report'}</span>
        </button>
      </div>

      {!pdfEntitlement.allowed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 p-4 text-xs text-[#B45309] dark:text-[#FBBF24]">
          <span>
            Branded PDF statements are unlocked on Personal Pro, Business, and Enterprise tiers.
          </span>
          <button
            type="button"
            onClick={() => setPlanPreview('personal_pro')}
            className="whitespace-nowrap rounded-lg bg-[#4338CA] px-3 py-1.5 font-semibold text-white cursor-pointer"
          >
            Preview Personal Pro
          </button>
        </div>
      )}

      {/* Statement Preview Card */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] overflow-hidden">
        <div className="bg-gradient-to-r from-[#1E1B4B] via-[#312E81] to-[#4338CA] px-6 py-5 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-[#A5B4FC]">
              PACE Executive Statement Preview
            </div>
            <h2 className="mt-1 font-display text-lg font-bold">{workspaceTitle}</h2>
          </div>
          <div className="text-right font-mono text-xs text-indigo-100/85">
            <div>Period: {formatMonthLabel(analytics.monthKey, lang)}</div>
            <div>Generated: {today} · INR</div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{t('totalIncome')}</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#047857] dark:text-[#34D399] monetary-value">
                {formatINR(analytics.totalIncomePaise, { lang })}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{t('totalExpenses')}</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                {formatINR(analytics.totalExpensePaise, { lang })}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Net Cash Flow</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                {formatINR(analytics.netSavingsPaise, { lang, showSign: true })}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Tracked Net Position</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#4338CA] dark:text-[#A5B4FC] monetary-value">
                {formatINR(accountsOverview.netWorthPaise, { lang })}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-3">
              Budget vs Actual Breakdown
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E6E4DD] dark:border-[#1E293B] text-[#64748B]">
                    <th className="py-2 pr-4 font-semibold">{t('fieldCategory')}</th>
                    <th className="py-2 px-3 text-right font-semibold">{t('availableTotal')}</th>
                    <th className="py-2 px-3 text-right font-semibold">{t('spentCol')}</th>
                    <th className="py-2 pl-3 text-right font-semibold">{t('fieldStatus')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B] font-mono tabular-nums monetary-value">
                  {budgetRows.map((row) => (
                    <tr key={row.category}>
                      <td className="py-2.5 pr-4 font-sans font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                        {translateCategory(lang, row.category)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#475569] dark:text-[#94A3B8]">
                        {row.availablePaise !== null
                          ? formatINR(row.availablePaise, { lang })
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {formatINR(row.spentPaise, { lang })}
                      </td>
                      <td className="py-2.5 pl-3 text-right uppercase text-xs font-semibold">
                        <span
                          className={
                            row.status === 'exceeded'
                              ? 'text-[#BE123C] dark:text-[#FB7185]'
                              : row.status === 'warning'
                                ? 'text-[#B45309] dark:text-[#FBBF24]'
                                : 'text-[#047857] dark:text-[#34D399]'
                          }
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Secondary Exports */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={handleDownloadTxCsv}
          className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 text-left hover:border-[#4338CA]/50 dark:hover:border-[#6366F1]/50 transition cursor-pointer"
        >
          <FileSpreadsheet className="h-5 w-5 text-[#4338CA] dark:text-[#818CF8]" />
          <div className="mt-3 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Export Transactions CSV
          </div>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Formula-safe RFC-4180 CSV of all {scopedTransactions.length} {workspaceMode} records.
          </p>
        </button>

        <button
          type="button"
          onClick={handleDownloadSubCsv}
          className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 text-left hover:border-[#4338CA]/50 dark:hover:border-[#6366F1]/50 transition cursor-pointer"
        >
          <FileText className="h-5 w-5 text-[#4338CA] dark:text-[#818CF8]" />
          <div className="mt-3 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Export Subscriptions CSV
          </div>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Active and paused recurring commitments with next renewal dates.
          </p>
        </button>

        <button
          type="button"
          onClick={handleDownloadBackup}
          className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 text-left hover:border-[#4338CA]/50 dark:hover:border-[#6366F1]/50 transition cursor-pointer"
        >
          <ShieldCheck className="h-5 w-5 text-[#4338CA] dark:text-[#818CF8]" />
          <div className="mt-3 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Export Complete JSON Backup
          </div>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Full schema-versioned backup of Personal &amp; Business workspaces.
          </p>
        </button>
      </div>
    </div>
  );
};
