import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Repeat } from 'lucide-react';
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
  const { state, today, workspaceMode, scopedTransactions, paySubscriptionNow, t } = useApp();
  const lang = state.preferences.language;

  const [viewMonthKey, setViewMonthKey] = useState<string>(() => getMonthKey(today));
  const [selectedDate, setSelectedDate] = useState<string>(today);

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

  // Group events by YYYY-MM-DD for viewed month
  const eventsByDate = useMemo(() => {
    const map = new Map<
      string,
      {
        expenseTotal: number;
        incomeTotal: number;
        renewalCount: number;
      }
    >();

    for (const tx of scopedTransactions) {
      if (tx.type === 'transfer') continue;
      if (getMonthKey(tx.date) !== viewMonthKey) continue;
      const entry = map.get(tx.date) ?? { expenseTotal: 0, incomeTotal: 0, renewalCount: 0 };
      if (tx.type === 'expense') entry.expenseTotal += tx.amountPaise;
      else if (tx.type === 'income') entry.incomeTotal += tx.amountPaise;
      map.set(tx.date, entry);
    }

    for (const sub of workspaceSubs) {
      if (sub.status !== 'active') continue;
      if (getMonthKey(sub.nextRenewalDate) !== viewMonthKey) continue;
      const entry = map.get(sub.nextRenewalDate) ?? {
        expenseTotal: 0,
        incomeTotal: 0,
        renewalCount: 0,
      };
      entry.renewalCount += 1;
      map.set(sub.nextRenewalDate, entry);
    }

    return map;
  }, [scopedTransactions, workspaceSubs, viewMonthKey]);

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          {t('calendarTitle')}
        </h1>
        <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
          {t('calendarSubtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Calendar Grid */}
        <section className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="font-display text-base sm:text-lg font-bold">
              {formatMonthLabel(viewMonthKey, lang)}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMonthKey((mk) => addMonthsToMonthKey(mk, -1))}
                aria-label="Previous month"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] hover:bg-[#EEF1F5] dark:hover:bg-[#1E232D] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMonthKey(getMonthKey(today));
                  setSelectedDate(today);
                }}
                className="min-h-[40px] px-3 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] hover:bg-[#EEF1F5] dark:hover:bg-[#1E232D] text-xs font-semibold cursor-pointer"
              >
                {t('todayLabel')}
              </button>
              <button
                type="button"
                onClick={() => setViewMonthKey((mk) => addMonthsToMonthKey(mk, 1))}
                aria-label="Next month"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] hover:bg-[#EEF1F5] dark:hover:bg-[#1E232D] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs font-medium text-[#6B7280] dark:text-[#848E9F]">
            {weekdays.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell.dateStr || !cell.dayNum) {
                return <div key={`empty-${idx}`} className="h-14 sm:h-16" />;
              }

              const ev = eventsByDate.get(cell.dateStr);
              const isToday = cell.dateStr === today;
              const isSelected = cell.dateStr === selectedDate;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr!)}
                  aria-label={formatDisplayDate(cell.dateStr, lang, 'long')}
                  aria-pressed={isSelected}
                  className={`h-14 sm:h-16 p-1.5 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#0A875D] dark:border-[#2EE6A6] bg-[#E7F7F0]/70 dark:bg-[#1B2A25]/80'
                      : isToday
                        ? 'border-[#94A3B8] dark:border-[#4B5563] bg-[#F6F7F9] dark:bg-[#1C2028]'
                        : 'border-transparent hover:bg-[#F6F7F9] dark:hover:bg-[#1C2028]'
                  }`}
                >
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isToday
                        ? 'font-bold text-[#0A875D] dark:text-[#2EE6A6]'
                        : 'font-medium'
                    }`}
                  >
                    {cell.dayNum}
                  </span>

                  {ev && (
                    <div className="flex items-center gap-1 flex-wrap">
                      {ev.renewalCount > 0 && (
                        <span
                          className="w-2 h-2 rounded-full bg-amber-500 dark:bg-amber-400"
                          title={t('calendarRenewalsLegend')}
                        />
                      )}
                      {ev.expenseTotal > 0 && (
                        <span
                          className="w-2 h-2 rounded-full bg-rose-500 dark:bg-rose-400"
                          title={t('calendarExpensesLegend')}
                        />
                      )}
                      {ev.incomeTotal > 0 && (
                        <span
                          className="w-2 h-2 rounded-full bg-[#0A875D] dark:bg-[#2EE6A6]"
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
          <div className="mt-5 pt-4 border-t border-[#E4E7EC] dark:border-[#252A34] flex flex-wrap items-center gap-5 text-xs text-[#6B7280] dark:text-[#848E9F]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 dark:bg-amber-400" />
              <span>{t('calendarRenewalsLegend')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 dark:bg-rose-400" />
              <span>{t('calendarExpensesLegend')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0A875D] dark:bg-[#2EE6A6]" />
              <span>{t('calendarIncomeLegend')}</span>
            </span>
          </div>
        </section>

        {/* Selected Day Details */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 space-y-4">
          <h2 className="text-sm font-semibold pb-3 border-b border-[#E4E7EC] dark:border-[#252A34]">
            {t('selectedDayDetails', {
              date: formatDisplayDate(selectedDate, lang, 'medium'),
            })}
          </h2>

          {selectedRenewals.length === 0 && selectedTransactions.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6B7280] dark:text-[#848E9F]">
              {t('noEventsOnDay')}
            </p>
          ) : (
            <div className="space-y-4">
              {selectedRenewals.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <Repeat className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('scheduledRenewal')}</span>
                  </div>
                  {selectedRenewals.map(({ sub, info }) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between gap-2 py-2 border-b border-[#E4E7EC] dark:border-[#252A34] last:border-b-0"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{sub.name}</div>
                        <div className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#848E9F]">
                          {formatINR(sub.amountPaise, { lang })}
                        </div>
                      </div>
                      {info.isEligibleToMarkPaid && (
                        <button
                          type="button"
                          onClick={() => paySubscriptionNow(sub.id)}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-xs font-semibold whitespace-nowrap cursor-pointer"
                        >
                          {t('markPaid')}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {selectedTransactions.length > 0 && (
                <ul className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]">
                  {selectedTransactions.map((tx) => (
                    <li
                      key={tx.id}
                      className="py-2.5 flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-medium truncate">
                          {tx.note || translateCategory(lang, tx.category)}
                        </div>
                        <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                          {translateCategory(lang, tx.category)}
                        </div>
                      </div>
                      <span
                        className={`font-mono font-semibold tabular-nums whitespace-nowrap ${
                          tx.type === 'income'
                            ? 'text-[#0A875D] dark:text-[#2EE6A6]'
                            : ''
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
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
