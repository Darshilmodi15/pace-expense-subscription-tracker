import React, { useMemo } from 'react';
import { Download, FileSpreadsheet, FileText, Lock, ShieldCheck } from 'lucide-react';
import { buildFinancialReportModel, downloadFinancialPdfReport } from '../domain/pdfReport';
import { exportSubscriptionsToCsv, exportTransactionsToCsv } from '../domain/csv';
import { serializeBackupJson } from '../storage/storage';
import { formatINR } from '../domain/money';
import { checkEntitlement } from '../domain/entitlements';
import { downloadTextFile } from '../utils/download';
import { useApp } from '../contexts/AppContext';

export const ReportsScreen: React.FC = () => {
  const { state, today, workspaceMode, scopedTransactions, pushToast, setPlanPreview } = useApp();
  const lang = state.preferences.language;

  const pdfEntitlement = checkEntitlement(state.planId, 'pdf_reports');
  const model = useMemo(
    () => buildFinancialReportModel(state, today, workspaceMode),
    [state, today, workspaceMode]
  );

  const handleDownloadPdf = () => {
    if (!pdfEntitlement.allowed) {
      pushToast({
        message: 'PDF export requires Personal Pro or higher. Switch preview tier to test it.',
        tone: 'warning',
      });
      return;
    }
    const { filename } = downloadFinancialPdfReport(state, today, workspaceMode);
    pushToast({ message: `Downloaded ${filename}`, tone: 'success' });
  };

  const handleDownloadTxCsv = () => {
    const csv = exportTransactionsToCsv(scopedTransactions);
    downloadTextFile(`pace-${workspaceMode}-transactions-${today}.csv`, csv, 'text/csv;charset=utf-8');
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Financial Reports &amp; Exports
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
            Generate executive PDF statements, CSV ledgers, and complete JSON backups strictly from
            live {workspaceMode} records.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadPdf}
          className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          {pdfEntitlement.allowed ? (
            <Download className="w-4 h-4" />
          ) : (
            <Lock className="w-4 h-4" />
          )}
          <span>Download PDF Report</span>
        </button>
      </div>

      {!pdfEntitlement.allowed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200">
          <span>
            Branded PDF statements are unlocked on Personal Pro, Business, and Enterprise tiers.
          </span>
          <button
            type="button"
            onClick={() => setPlanPreview('personal_pro')}
            className="whitespace-nowrap rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-[#0D0F12]"
          >
            Preview Personal Pro
          </button>
        </div>
      )}

      {/* Statement Preview Card */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] overflow-hidden">
        <div className="bg-[#0D1117] px-6 py-5 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-[#2EE6A6]">
              PACE Executive Statement Preview
            </div>
            <h2 className="mt-1 font-display text-lg font-bold">{model.workspaceTitle}</h2>
          </div>
          <div className="text-right font-mono text-xs text-[#9AA5B5]">
            <div>Period: {model.periodLabel}</div>
            <div>Generated: {model.generatedDate} · INR</div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Total Income</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A875D] dark:text-[#2EE6A6]">
                {formatINR(model.totalIncomePaise, { lang })}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Total Expenses</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums">
                {formatINR(model.totalExpensePaise, { lang })}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Net Cash Flow</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums">
                {formatINR(model.netCashFlowPaise, { lang, showSign: true })}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Tracked Net Position</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums">
                {formatINR(model.netWorthPaise, { lang })}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#848E9F] mb-3">
              Budget vs Actual Breakdown
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E4E7EC] dark:border-[#252A34] text-[#6B7280] dark:text-[#848E9F]">
                    <th className="py-2 pr-4 font-semibold">Category</th>
                    <th className="py-2 px-3 text-right font-semibold">Available</th>
                    <th className="py-2 px-3 text-right font-semibold">Spent</th>
                    <th className="py-2 pl-3 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC] dark:divide-[#252A34] font-mono tabular-nums">
                  {model.budgetRows.map((row) => (
                    <tr key={row.category}>
                      <td className="py-2.5 pr-4 font-sans font-medium">{row.category}</td>
                      <td className="py-2.5 px-3 text-right">
                        {row.availablePaise !== null
                          ? formatINR(row.availablePaise, { lang })
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        {formatINR(row.spentPaise, { lang })}
                      </td>
                      <td className="py-2.5 pl-3 text-right uppercase text-xs">{row.status}</td>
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
          className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 text-left hover:border-[#0A875D]/50 transition cursor-pointer"
        >
          <FileSpreadsheet className="h-5 w-5 text-[#0A875D] dark:text-[#2EE6A6]" />
          <div className="mt-3 text-sm font-bold">Export Transactions CSV</div>
          <p className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F]">
            RFC-4180 CSV of all {scopedTransactions.length} {workspaceMode} transactions.
          </p>
        </button>

        <button
          type="button"
          onClick={handleDownloadSubCsv}
          className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 text-left hover:border-[#0A875D]/50 transition cursor-pointer"
        >
          <FileText className="h-5 w-5 text-[#0A875D] dark:text-[#2EE6A6]" />
          <div className="mt-3 text-sm font-bold">Export Subscriptions CSV</div>
          <p className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F]">
            Active and paused recurring commitments with next renewal dates.
          </p>
        </button>

        <button
          type="button"
          onClick={handleDownloadBackup}
          className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 text-left hover:border-[#0A875D]/50 transition cursor-pointer"
        >
          <ShieldCheck className="h-5 w-5 text-[#0A875D] dark:text-[#2EE6A6]" />
          <div className="mt-3 text-sm font-bold">Export Complete JSON Backup</div>
          <p className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F]">
            Full schema-versioned backup of Personal &amp; Business workspaces.
          </p>
        </button>
      </div>
    </div>
  );
};
