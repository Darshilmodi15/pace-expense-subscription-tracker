import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, Receipt, Repeat } from 'lucide-react';
import {
  addMonthsToMonthKey,
  daysInMonth,
  formatDateParts,
  formatDisplayDate,
  formatMonthLabel,
  getDayOfWeek,
  getMonthKey,
  parseMonthKey,
} from '../domain/dates';
import { formatINR } from '../domain/money';
import { getSubscriptionRenewalInfo } from '../domain/subscriptions';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_HI = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const WEEKDAYS_GU = ['રવિ', 'સોમ', 'મંગળ', 'બુધ', 'ગુરુ', 'શુક્ર', 'શનિ'];

export const CalendarScreen: React.FC = () => {
  const {
    state,
    today,
    workspaceMode,
    scopedTransactions,
    safeToSpend,
    paySubscriptionNow,
    payBillNow,
    settleInvoiceNow,
    t,
  } = useApp();
  const lang = state.preferences.language;

  const [viewMonthKey, setViewMonthKey] = useState<string>(() => getMonthKey(today));
  const [selectedDate, setSelectedDate] = useState<string>(today);

  // Sync viewed month & selected date when Date Time-Travel changes `today`
  useEffect(() => {
    setViewMonthKey(getMonthKey(today));
    setSelectedDate(today);
  }, [today]);

  const weekdays =
    lang === 'hi' ? WEEKDAYS_HI : lang === 'gu' ? WEEKDAYS_GU : WEEKDAYS_EN;

  const calendarCells = useMemo(() => {
    const parsed = parseMonthKey(viewMonthKey) ?? { year: 2026, month: 6 };
    const totalDays = daysInMonth(parsed.year, parsed.month);
    const firstDow = getDayOfWeek(formatDateParts(parsed.year, parsed.month, 1));
    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];

    for (let i = 0; i < firstDow; i += 1) {
      cells.push({ dateStr: null, dayNum: null });
    }
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push({
        dateStr: formatDateParts(parsed.year, parsed.month, d),
        dayNum: d,
      });
    }
    return cells;
  }, [viewMonthKey]);

  const workspaceSubs = useMemo(
    () => (workspaceMode === 'personal' ? state.subscriptions : []),
    [workspaceMode, state.subscriptions]
  );

  const workspaceUnpaidBills = useMemo(
    () =>
      state.bills.filter(
        (b) => b.workspace === workspaceMode && b.status === 'unpaid'
      ),
    [state.bills, workspaceMode]
  );

  const workspaceOpenInvoices = useMemo(
    () =>
      workspaceMode === 'business'
        ? state.business.invoices.filter((inv) => inv.status !== 'paid')
        : [],
    [workspaceMode, state.business.invoices]
  );

  // Group events by YYYY-MM-DD for viewed month
  const eventsByDate = useMemo(() => {
    const map = new Map<
      string,
      {
        expenseTotal: number;
        incomeTotal: number;
        renewalCount: number;
        billCount: number;
        invoiceCount: number;
      }
    >();

    const ensure = (d: string) => {
      let e = map.get(d);
      if (!e) {
        e = { expenseTotal: 0, incomeTotal: 0, renewalCount: 0, billCount: 0, invoiceCount: 0 };
        map.set(d, e);
      }
      return e;
    };

    for (const tx of scopedTransactions) {
      if (tx.type === 'transfer') continue;
      if (getMonthKey(tx.date) !== viewMonthKey) continue;
      const entry = ensure(tx.date);
      if (tx.type === 'expense') entry.expenseTotal += tx.amountPaise;
      else if (tx.type === 'income') entry.incomeTotal += tx.amountPaise;
    }

    for (const sub of workspaceSubs) {
      if (sub.status !== 'active') continue;
      if (getMonthKey(sub.nextRenewalDate) !== viewMonthKey) continue;
      ensure(sub.nextRenewalDate).renewalCount += 1;
    }

    for (const bill of workspaceUnpaidBills) {
      if (getMonthKey(bill.dueDate) !== viewMonthKey) continue;
      ensure(bill.dueDate).billCount += 1;
    }

    for (const inv of workspaceOpenInvoices) {
      if (getMonthKey(inv.dueDate) !== viewMonthKey) continue;
      ensure(inv.dueDate).invoiceCount += 1;
    }

    return map;
  }, [scopedTransactions, workspaceSubs, workspaceUnpaidBills, workspaceOpenInvoices, viewMonthKey]);

  // Daily heatmap threshold (baseline = Safe-to-Spend daily or ₹1,800)
  const dailyThresholdPaise = Math.max(100_000, safeToSpend.dailyPaise ?? 180_000);

  const selectedTransactions = useMemo(
    () => scopedTransactions.filter((tx) => tx.date === selectedDate),
    [scopedTransactions, selectedDate]
  );

  const selectedRenewals = useMemo(
    () =>
      workspaceSubs
        .filter((s) => s.status === 'active' && s.nextRenewalDate === selectedDate)
        .map((sub) => ({
          sub,
          info: getSubscriptionRenewalInfo(sub, today, scopedTransactions),
        })),
    [workspaceSubs, selectedDate, today, scopedTransactions]
  );

  const selectedBills = useMemo(
    () => workspaceUnpaidBills.filter((b) => b.dueDate === selectedDate),
    [workspaceUnpaidBills, selectedDate]
  );

  const selectedInvoices = useMemo(
    () => workspaceOpenInvoices.filter((inv) => inv.dueDate === selectedDate),
    [workspaceOpenInvoices, selectedDate]
  );

  const hasDayEvents =
    selectedRenewals.length > 0 ||
    selectedBills.length > 0 ||
    selectedInvoices.length > 0 ||
    selectedTransactions.length > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          {t('calendarTitle')}
        </h1>
        <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
          {t('calendarSubtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Calendar Grid + Spending Heatmap */}
        <section className="lg:col-span-8 pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {formatMonthLabel(viewMonthKey, lang)}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMonthKey((mk) => addMonthsToMonthKey(mk, -1))}
                aria-label="Previous month"
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl border border-[#E6E4DD] dark:border-[#232F46] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMonthKey(getMonthKey(today));
                  setSelectedDate(today);
                }}
                className="min-h-[38px] px-3 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] text-xs font-semibold cursor-pointer"
              >
                {t('todayLabel')}
              </button>
              <button
                type="button"
                onClick={() => setViewMonthKey((mk) => addMonthsToMonthKey(mk, 1))}
                aria-label="Next month"
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl border border-[#E6E4DD] dark:border-[#232F46] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs font-medium text-[#64748B]">
            {weekdays.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell.dateStr || !cell.dayNum) {
                return <div key={`empty-${idx}`} className="h-14 sm:h-16" />;
              }

              const ev = eventsByDate.get(cell.dateStr);
              const isToday = cell.dateStr === today;
              const isSelected = cell.dateStr === selectedDate;

              // Subtle heatmap intensity based on daily spend vs safe-to-spend threshold
              let heatBg = '';
              if (!isSelected && ev && ev.expenseTotal > 0) {
                const ratio = ev.expenseTotal / dailyThresholdPaise;
                if (ratio >= 2.2) {
                  heatBg = 'bg-rose-500/14 dark:bg-rose-500/18';
                } else if (ratio >= 1.0) {
                  heatBg = 'bg-amber-500/12 dark:bg-amber-500/15';
                } else {
                  heatBg = 'bg-indigo-500/8 dark:bg-indigo-500/12';
                }
              }

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr!)}
                  aria-label={formatDisplayDate(cell.dateStr, lang, 'long')}
                  aria-pressed={isSelected}
                  className={`h-14 sm:h-16 p-1.5 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#4338CA] dark:border-[#6366F1] bg-[#EEF2FF] dark:bg-[#6366F1]/20'
                      : isToday
                        ? 'border-[#4338CA]/50 dark:border-[#818CF8]/50 bg-[#F8F7F4] dark:bg-[#171F30]'
                        : `border-transparent hover:bg-[#F8F7F4] dark:hover:bg-[#171F30] ${heatBg}`
                  }`}
                >
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isToday
                        ? 'font-bold text-[#4338CA] dark:text-[#A5B4FC]'
                        : 'font-medium text-[#0F172A] dark:text-[#F8FAFC]'
                    }`}
                  >
                    {cell.dayNum}
                  </span>

                  {ev && (
                    <div className="flex items-center gap-1 flex-wrap">
                      {(ev.renewalCount > 0 || ev.billCount > 0 || ev.invoiceCount > 0) && (
                        <span
                          className="w-2 h-2 rounded-full bg-[#B45309] dark:bg-[#FBBF24]"
                          title="Scheduled renewal / bill / invoice"
                        />
                      )}
                      {ev.expenseTotal > 0 && (
                        <span
                          className="w-2 h-2 rounded-full bg-[#BE123C] dark:bg-[#FB7185]"
                          title={t('calendarExpensesLegend')}
                        />
                      )}
                      {ev.incomeTotal > 0 && (
                        <span
                          className="w-2 h-2 rounded-full bg-[#047857] dark:bg-[#34D399]"
                          title={t('calendarIncomeLegend')}
                        />
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-5 pt-4 border-t border-[#E6E4DD] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B45309] dark:bg-[#FBBF24]" />
                <span>{t('calendarRenewalsLegend')} / Bills</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#BE123C] dark:bg-[#FB7185]" />
                <span>{t('calendarExpensesLegend')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#047857] dark:bg-[#34D399]" />
                <span>{t('calendarIncomeLegend')}</span>
              </span>
            </div>
            <span className="text-[11px]">{t('calendarHeatmapLegend')}</span>
          </div>
        </section>

        {/* Selected Day Details */}
        <section className="lg:col-span-4 pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 space-y-4">
          <h2 className="text-sm font-semibold pb-3 border-b border-[#E6E4DD] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC]">
            {t('selectedDayDetails', {
              date: formatDisplayDate(selectedDate, lang, 'medium'),
            })}
          </h2>

          {!hasDayEvents ? (
            <p className="py-8 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
              {t('noEventsOnDay')}
            </p>
          ) : (
            <div className="space-y-4">
              {selectedRenewals.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] flex items-center gap-1.5">
                    <Repeat className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('scheduledRenewal')}</span>
                  </div>
                  {selectedRenewals.map(({ sub, info }) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between gap-2 py-2 border-b border-[#E6E4DD] dark:border-[#1E293B] last:border-b-0"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate text-[#0F172A] dark:text-[#F8FAFC]">
                          {sub.name}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-[#64748B] monetary-value">
                          {formatINR(sub.amountPaise, { lang })}
                        </div>
                      </div>
                      {info.isEligibleToMarkPaid && (
                        <button
                          type="button"
                          onClick={() => paySubscriptionNow(sub.id)}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-[#4338CA] dark:bg-[#6366F1] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                        >
                          {t('markPaid')}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {selectedBills.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Scheduled Bills</span>
                  </div>
                  {selectedBills.map((bill) => (
                    <div
                      key={bill.id}
                      className="flex items-center justify-between gap-2 py-2 border-b border-[#E6E4DD] dark:border-[#1E293B] last:border-b-0"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate text-[#0F172A] dark:text-[#F8FAFC]">
                          {bill.name}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-[#64748B] monetary-value">
                          {formatINR(bill.amountPaise, { lang })}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => payBillNow(bill.id)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-[#4338CA] dark:bg-[#6366F1] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        {t('markPaid')}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {selectedInvoices.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#0EA5E9] dark:text-[#38BDF8] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Business Invoices Due</span>
                  </div>
                  {selectedInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between gap-2 py-2 border-b border-[#E6E4DD] dark:border-[#1E293B] last:border-b-0"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate text-[#0F172A] dark:text-[#F8FAFC]">
                          {inv.invoiceNumber} · {inv.contactName}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-[#64748B] monetary-value">
                          {formatINR(inv.amountPaise, { lang })} ({inv.direction === 'receivable' ? 'AR' : 'AP'})
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => settleInvoiceNow(inv.id)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-[#4338CA] dark:bg-[#6366F1] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        Settle
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {selectedTransactions.length > 0 && (
                <ul className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]">
                  {selectedTransactions.map((tx) => (
                    <li
                      key={tx.id}
                      className="py-2.5 flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-medium truncate text-[#0F172A] dark:text-[#F8FAFC]">
                          {tx.note || translateCategory(lang, tx.category)}
                        </div>
                        <div className="text-xs text-[#64748B]">
                          {translateCategory(lang, tx.category)}
                        </div>
                      </div>
                      <span
                        className={`font-mono font-semibold tabular-nums whitespace-nowrap monetary-value ${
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
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
