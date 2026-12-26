import { jsPDF } from 'jspdf';
import type { PaceState, WorkspaceMode } from './types';
import { formatMonthLabel, getMonthKey } from './dates';
import { formatINR } from './money';
import { evaluateAllBudgets } from './budgets';
import { calculateAnalytics } from './analytics';
import { calculateMonthEndForecast } from './forecast';
import { calculateMonthlyBurn, calculateYearlyCommitment } from './subscriptions';
import { evaluateAllSavingsGoals } from './goals';
import { calculateAccountBalances } from './accounts';
import { calculateBusinessSummary } from './business';

export interface FinancialReportModel {
  workspace: WorkspaceMode;
  workspaceTitle: string;
  monthKey: string;
  periodLabel: string;
  generatedDate: string;
  currency: 'INR';
  totalIncomePaise: number;
  totalExpensePaise: number;
  netCashFlowPaise: number;
  savingsRatePercent: number | null;
  projectedMonthEndPaise: number;
  overallBudgetAvailablePaise: number | null;
  netWorthPaise: number;
  monthlyBurnPaise: number;
  yearlyCommitmentPaise: number;
  budgetRows: Array<{
    category: string;
    availablePaise: number | null;
    spentPaise: number;
    status: string;
  }>;
  topExpenses: Array<{ category: string; amountPaise: number; sharePercent: number }>;
  goalsRows: Array<{ name: string; savedPaise: number; targetPaise: number; percent: number }>;
  businessMetrics?: {
    openReceivablesPaise: number;
    openPayablesPaise: number;
    pendingApprovalsCount: number;
    overdueInvoicesCount: number;
  };
}

/**
 * Pure report model builder — unit-testable separately from jsPDF rendering.
 */
export function buildFinancialReportModel(
  state: PaceState,
  today: string,
  workspace: WorkspaceMode
): FinancialReportModel {
  const monthKey = getMonthKey(today);
  const periodLabel = formatMonthLabel(monthKey, 'en');
  const scopedTxs = state.transactions.filter(
    (tx) => (tx.workspace ?? 'personal') === workspace
  );
  const activeBudgets = workspace === 'personal' ? state.budgets : state.business.budgets;
  const activeSubs = workspace === 'personal' ? state.subscriptions : [];

  const analytics = calculateAnalytics(scopedTxs, today, 6);
  const budgetsSummary = evaluateAllBudgets(scopedTxs, activeBudgets, monthKey);
  const forecast = calculateMonthEndForecast(scopedTxs, activeSubs, activeBudgets, today);
  const accountsSummary = calculateAccountBalances(state.accounts, scopedTxs, workspace);
  const goalsSummary =
    workspace === 'personal' ? evaluateAllSavingsGoals(state.savingsGoals, today) : null;

  const budgetRows = Object.entries(budgetsSummary.categories).map(([category, ev]) => ({
    category,
    availablePaise: ev.availableBudgetPaise,
    spentPaise: ev.spentPaise,
    status: ev.status,
  }));

  const topExpenses = analytics.categoryBreakdown
    .filter((item) => item.amountPaise > 0)
    .map((item) => ({
      category: item.category,
      amountPaise: item.amountPaise,
      sharePercent: Math.round(item.sharePercent),
    }));

  const goalsRows = goalsSummary
    ? goalsSummary.evaluations.map((ev) => ({
        name: ev.goal.name,
        savedPaise: ev.savedPaise,
        targetPaise: ev.goal.targetAmountPaise,
        percent: ev.progressPercent,
      }))
    : [];

  const businessMetrics =
    workspace === 'business'
      ? (() => {
          const s = calculateBusinessSummary(state.business, today);
          return {
            openReceivablesPaise: s.totalReceivablesOpenPaise,
            openPayablesPaise: s.totalPayablesOpenPaise,
            pendingApprovalsCount: s.pendingApprovalCount,
            overdueInvoicesCount: s.overdueInvoiceCount,
          };
        })()
      : undefined;

  return {
    workspace,
    workspaceTitle:
      workspace === 'personal'
        ? 'Personal Financial Statement'
        : `${state.business.organizationName} — Business Financial Report`,
    monthKey,
    periodLabel,
    generatedDate: today,
    currency: 'INR',
    totalIncomePaise: analytics.totalIncomePaise,
    totalExpensePaise: analytics.totalExpensePaise,
    netCashFlowPaise: analytics.netSavingsPaise,
    savingsRatePercent: analytics.savingsRatePercent,
    projectedMonthEndPaise: forecast.projectedTotalPaise,
    overallBudgetAvailablePaise: budgetsSummary.overall.availableBudgetPaise,
    netWorthPaise: accountsSummary.netWorthPaise,
    monthlyBurnPaise: calculateMonthlyBurn(activeSubs),
    yearlyCommitmentPaise: calculateYearlyCommitment(activeSubs),
    budgetRows,
    topExpenses,
    goalsRows,
    businessMetrics,
  };
}

function pdfMoney(paise: number): string {
  // Replace Unicode rupee glyph with "INR " for reliable built-in Helvetica PDF encoding
  return formatINR(paise, { lang: 'en' }).replace('₹', 'INR ');
}

/**
 * Generates and downloads a real branded PDF financial report using jsPDF.
 */
export function downloadFinancialPdfReport(
  state: PaceState,
  today: string,
  workspace: WorkspaceMode
): { filename: string; model: FinancialReportModel } {
  const model = buildFinancialReportModel(state, today, workspace);
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  let y = 48;

  // Header band
  doc.setFillColor(13, 15, 18);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(46, 230, 166);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('PACE', margin, 40);

  doc.setTextColor(243, 245, 248);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(model.workspaceTitle, margin, 60);

  doc.setFontSize(9.5);
  doc.setTextColor(180, 190, 205);
  doc.text(
    `Period: ${model.periodLabel}   |   Currency: ${model.currency}   |   Generated: ${model.generatedDate}`,
    pageWidth - margin,
    60,
    { align: 'right' }
  );

  y = 114;

  // Executive KPI Summary
  doc.setTextColor(16, 20, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Executive Summary', margin, y);
  y += 18;

  const kpis: Array<[string, string]> = [
    ['Total Income', pdfMoney(model.totalIncomePaise)],
    ['Total Expenses', pdfMoney(model.totalExpensePaise)],
    ['Net Cash Flow', pdfMoney(model.netCashFlowPaise)],
    [
      'Savings Rate',
      model.savingsRatePercent !== null ? `${model.savingsRatePercent}%` : 'N/A',
    ],
    ['Tracked Net Worth', pdfMoney(model.netWorthPaise)],
    ['Projected Month-End Spend', pdfMoney(model.projectedMonthEndPaise)],
  ];

  const colW = (pageWidth - margin * 2 - 20) / 3;
  kpis.forEach(([label, value], idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = margin + col * (colW + 10);
    const boxY = y + row * 56;
    doc.setFillColor(246, 247, 249);
    doc.setDrawColor(220, 226, 234);
    doc.roundedRect(x, boxY, colW, 46, 4, 4, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(92, 102, 117);
    doc.text(label, x + 10, boxY + 16);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(16, 20, 27);
    doc.text(value, x + 10, boxY + 34);
  });

  y += 126;

  // Budget Performance Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(16, 20, 27);
  doc.text('Budget vs Actual Performance', margin, y);
  y += 16;

  doc.setFillColor(235, 240, 246);
  doc.rect(margin, y, pageWidth - margin * 2, 22, 'F');
  doc.setFontSize(9);
  doc.setTextColor(55, 65, 81);
  doc.text('Category', margin + 8, y + 14);
  doc.text('Available Budget', margin + 170, y + 14);
  doc.text('Actual Spent', margin + 310, y + 14);
  doc.text('Status', margin + 435, y + 14);
  y += 28;

  doc.setFont('helvetica', 'normal');
  for (const row of model.budgetRows) {
    doc.setTextColor(16, 20, 27);
    doc.text(row.category, margin + 8, y);
    doc.text(
      row.availablePaise !== null ? pdfMoney(row.availablePaise) : 'No budget',
      margin + 170,
      y
    );
    doc.text(pdfMoney(row.spentPaise), margin + 310, y);
    doc.text(row.status.toUpperCase(), margin + 435, y);
    doc.setDrawColor(232, 236, 242);
    doc.line(margin, y + 6, pageWidth - margin, y + 6);
    y += 20;
  }

  y += 14;

  // Workspace-specific section
  if (model.workspace === 'personal') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(16, 20, 27);
    doc.text('Subscriptions & Savings Goals', margin, y);
    y += 18;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(45, 55, 72);
    doc.text(
      `Active Subscription Monthly Burn: ${pdfMoney(model.monthlyBurnPaise)}   |   Annualized Commitment: ${pdfMoney(model.yearlyCommitmentPaise)}`,
      margin,
      y
    );
    y += 20;

    if (model.goalsRows.length > 0) {
      for (const g of model.goalsRows) {
        doc.text(
          `• ${g.name}: ${pdfMoney(g.savedPaise)} of ${pdfMoney(g.targetPaise)} (${g.percent}% funded)`,
          margin + 6,
          y
        );
        y += 16;
      }
    }
  } else if (model.businessMetrics) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(16, 20, 27);
    doc.text('Business Receivables, Payables & Governance', margin, y);
    y += 18;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(45, 55, 72);
    doc.text(
      `Open Receivables: ${pdfMoney(model.businessMetrics.openReceivablesPaise)}   |   Open Payables: ${pdfMoney(model.businessMetrics.openPayablesPaise)}`,
      margin,
      y
    );
    y += 18;
    doc.text(
      `Pending Expense Approvals: ${model.businessMetrics.pendingApprovalsCount}   |   Overdue Invoices: ${model.businessMetrics.overdueInvoicesCount}`,
      margin,
      y
    );
    y += 20;
  }

  // Footer disclaimer
  const footerY = doc.internal.pageSize.getHeight() - 32;
  doc.setFontSize(8);
  doc.setTextColor(120, 130, 145);
  doc.text(
    'Generated by PACE Financial Platform (Local Demo Mode). Figures derived strictly from active workspace records.',
    margin,
    footerY
  );

  const filename = `pace-${workspace}-report-${model.monthKey}.pdf`;
  doc.save(filename);
  return { filename, model };
}
