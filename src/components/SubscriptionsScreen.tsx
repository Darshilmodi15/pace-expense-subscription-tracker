import React, { useMemo, useState } from 'react';
import {
  Download,
  Plus,
  Check,
  Pause,
  Play,
  Pencil,
  Trash2,
  AlertCircle,
  Clock,
  CalendarPlus,
  Sparkles,
  Layers,
} from 'lucide-react';
import type { Subscription } from '../domain/types';
import { addDays, formatDisplayDate } from '../domain/dates';
import { formatINR } from '../domain/money';
import {
  getSubscriptionRenewalInfo,
  getUnpaidRenewalsDueByMonthEndTotal,
} from '../domain/subscriptions';
import {
  analyzeSubscriptionWaste,
  detectPotentialSubscriptions,
  generateRenewalsIcs,
} from '../domain/smartParser';
import { exportSubscriptionsToCsv } from '../domain/csv';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';
import { downloadTextFile } from '../utils/download';
import { ConfirmDialog } from './ConfirmDialog';

export const SubscriptionsScreen: React.FC = () => {
  const {
    state,
    today,
    scopedTransactions,
    monthlyBurnPaise,
    yearlyCommitmentPaise,
    openSubscriptionModal,
    deleteSubscription,
    togglePauseSubscription,
    paySubscriptionNow,
    pushToast,
    t,
  } = useApp();

  const lang = state.preferences.language;
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'paused'>('all');
  const [confirmDeleteSub, setConfirmDeleteSub] = useState<Subscription | null>(null);

  const personalTxs = useMemo(
    () => state.transactions.filter((tx) => (tx.workspace ?? 'personal') === 'personal'),
    [state.transactions]
  );

  const enriched = useMemo(() => {
    return state.subscriptions
      .map((sub) => ({
        sub,
        info: getSubscriptionRenewalInfo(sub, today, personalTxs),
      }))
      .sort((a, b) => {
        const order = { overdue: 0, 'due-soon': 1, upcoming: 2, paused: 3 };
        if (order[a.info.urgency] !== order[b.info.urgency]) {
          return order[a.info.urgency] - order[b.info.urgency];
        }
        return a.sub.nextRenewalDate.localeCompare(b.sub.nextRenewalDate);
      });
  }, [state.subscriptions, today, personalTxs]);

  const visibleList = useMemo(() => {
    if (filterTab === 'all') return enriched;
    return enriched.filter((x) => x.sub.status === filterTab);
  }, [enriched, filterTab]);

  const dueThisMonthPaise = useMemo(
    () => getUnpaidRenewalsDueByMonthEndTotal(state.subscriptions, today, personalTxs),
    [state.subscriptions, today, personalTxs]
  );

  const wasteReport = useMemo(
    () => analyzeSubscriptionWaste(state.subscriptions),
    [state.subscriptions]
  );

  const detectedRecurring = useMemo(
    () => detectPotentialSubscriptions(scopedTransactions, state.subscriptions),
    [scopedTransactions, state.subscriptions]
  );

  const activeCount = enriched.filter((x) => x.sub.status === 'active').length;
  const pausedCount = enriched.filter((x) => x.sub.status === 'paused').length;
  const urgentCount = enriched.filter(
    (x) => x.info.urgency === 'overdue' || x.info.urgency === 'due-soon'
  ).length;

  const handleExportCsv = () => {
    const csv = exportSubscriptionsToCsv(state.subscriptions);
    downloadTextFile(`pace-subscriptions-${today}.csv`, csv, 'text/csv;charset=utf-8');
    pushToast({ message: t('csvExportSuccess'), tone: 'success' });
  };

  const handleExportIcs = () => {
    const personalBills = state.bills.filter((b) => b.workspace === 'personal');
    const ics = generateRenewalsIcs(state.subscriptions, personalBills);
    downloadTextFile(`pace-renewals-${today}.ics`, ics, 'text/calendar;charset=utf-8');
    pushToast({
      message: 'Exported .ics calendar with 3-day-prior renewal alerts.',
      tone: 'success',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {t('subscriptionsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            {t('subscriptionsSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportIcs}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#1E293B] bg-white dark:bg-[#111623] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
            <span>{t('exportIcs')}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#1E293B] bg-white dark:bg-[#111623] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
            <span>{t('exportCsv')}</span>
          </button>
          <button
            type="button"
            onClick={() => openSubscriptionModal(null)}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t('addSubscription')}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:divide-x sm:divide-[#E6E4DD] dark:sm:divide-[#1E293B]">
        <div>
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            {t('monthlyBurnTitle')}
          </div>
          <div
            data-testid="subs-monthly-burn"
            className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-[#4338CA] dark:text-[#A5B4FC] monetary-value"
          >
            {formatINR(monthlyBurnPaise, { lang })}
          </div>
          <div className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums monetary-value">
            {t('annualCommitmentLabel', {
              amount: formatINR(yearlyCommitmentPaise, { lang }),
            })}
          </div>
        </div>

        <div className="sm:pl-6">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            {t('unpaidRenewalsLabel')}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
            {formatINR(dueThisMonthPaise, { lang })}
          </div>
          <div className="mt-1 text-xs text-[#B45309] dark:text-[#FBBF24] font-semibold">
            {urgentCount} · {t('upcomingSevenDays')}
          </div>
        </div>

        <div className="sm:pl-6">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            {t('fieldStatus')}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {activeCount} {t('active')}
          </div>
          <div className="mt-1 text-xs text-[#047857] dark:text-[#34D399] font-medium monetary-value">
            {pausedCount} {t('paused')}
            {wasteReport.pausedAnnualSavingsPaise > 0
              ? ` · saving ${formatINR(wasteReport.pausedAnnualSavingsPaise, { lang })}/yr`
              : ''}
          </div>
        </div>
      </section>

      {/* Subscription Waste & Annualized Cost Analyzer */}
      {state.subscriptions.length > 0 && (
        <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {t('subscriptionWasteTitle')}
              </h2>
            </div>
            <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] monetary-value">
              Annual switch potential (~15%):{' '}
              <strong className="text-[#047857] dark:text-[#34D399]">
                {formatINR(wasteReport.monthlyToYearlyPotentialPaise, { lang })}/yr
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {wasteReport.duplicateCategories.length > 0 ? (
              wasteReport.duplicateCategories.map((dup) => (
                <div
                  key={dup.category}
                  className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
                      {dup.count} active plans in {translateCategory(lang, dup.category)}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                      {formatINR(dup.totalMonthlyPaise, { lang })}/mo
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] truncate">
                    {dup.names.join(' · ')}
                  </p>
                </div>
              ))
            ) : (
              <div className="md:col-span-2 p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] text-xs text-[#475569] dark:text-[#94A3B8]">
                No duplicate category subscriptions detected across active plans.
              </div>
            )}
          </div>
        </section>
      )}

      {/* Auto-Detected Recurring Expense Candidates */}
      {detectedRecurring.length > 0 && (
        <section className="rounded-2xl bg-[#EEF2FF]/70 dark:bg-[#171F30] border border-[#4338CA]/25 dark:border-[#6366F1]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles
              className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#3730A3] dark:text-[#A5B4FC]">
                {t('recurringDetectedTitle')}
              </div>
              <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                <strong>{detectedRecurring[0].suggestedName}</strong> appeared in{' '}
                {detectedRecurring[0].occurrences} different months (avg{' '}
                <span className="font-mono font-semibold monetary-value">
                  {formatINR(detectedRecurring[0].averageAmountPaise, { lang })}
                </span>
                ).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              openSubscriptionModal(null, {
                name: detectedRecurring[0].suggestedName,
                amountPaise: detectedRecurring[0].averageAmountPaise,
                category: detectedRecurring[0].category,
                cycle: 'monthly',
                nextRenewalDate: addDays(today, 7),
                status: 'active',
              })
            }
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            {t('trackAsSubscription')}
          </button>
        </section>
      )}

      {/* Segmented Filter Control */}
      <div className="flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter subscriptions"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F2F1EC] dark:bg-[#171F30]"
        >
          {(['all', 'active', 'paused'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={filterTab === tab}
              onClick={() => setFilterTab(tab)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filterTab === tab
                  ? 'bg-white dark:bg-[#232F46] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {tab === 'all' ? t('all') : tab === 'active' ? t('active') : t('paused')}
            </button>
          ))}
        </div>
      </div>

      {/* Subscriptions Renewal Radar List */}
      <section
        data-tour="renewal-radar"
        className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] overflow-hidden"
      >
        {visibleList.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {t('noSubscriptionsTitle')}
            </h2>
            <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto">
              {t('noSubscriptionsBody')}
            </p>
            <button
              type="button"
              onClick={() => openSubscriptionModal(null)}
              className="mt-4 min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] dark:bg-[#6366F1] text-white text-sm font-semibold cursor-pointer"
            >
              {t('addFirstSubscription')}
            </button>
          </div>
        ) : (
          <ul
            data-testid="subscriptions-list"
            className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]"
          >
            {visibleList.map(({ sub, info }) => {
              const isOverdue = info.urgency === 'overdue';
              const isDueSoon = info.urgency === 'due-soon';
              const isPaused = info.urgency === 'paused';
              const annualPaise = wasteReport.perSubAnnual[sub.id] ?? 0;

              const statusText = isPaused
                ? t('paused')
                : isOverdue
                  ? t('overdueByDays', { days: Math.abs(info.daysUntil ?? 1) })
                  : isDueSoon
                    ? info.daysUntil === 0
                      ? t('dueToday')
                      : t('dueInDays', { days: info.daysUntil ?? 1 })
                    : t('renewsOn', {
                        date: formatDisplayDate(sub.nextRenewalDate, lang, 'medium'),
                      });

              return (
                <li
                  key={sub.id}
                  className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                    isPaused ? 'opacity-70' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {sub.name}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md ${
                          isOverdue
                            ? 'bg-rose-500/12 text-[#BE123C] dark:text-[#FB7185]'
                            : isDueSoon
                              ? 'bg-amber-500/12 text-[#B45309] dark:text-[#FBBF24]'
                              : isPaused
                                ? 'bg-[#F2F1EC] dark:bg-[#171F30] text-[#64748B]'
                                : 'bg-emerald-500/12 text-[#047857] dark:text-[#34D399]'
                        }`}
                      >
                        {isOverdue && <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                        {isDueSoon && <Clock className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>{statusText}</span>
                      </span>
                    </div>

                    <div className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{translateCategory(lang, sub.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sub.cycle === 'monthly' ? t('monthly') : t('yearly')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDisplayDate(sub.nextRenewalDate, lang, 'medium')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums monetary-value">
                        {formatINR(annualPaise, { lang })}/yr
                      </span>
                      {sub.cycle === 'yearly' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums monetary-value">
                            {t('monthlyEquivalent', {
                              amount: formatINR(info.monthlyEquivalentPaise, { lang }),
                            })}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Amount & Actions */}
                  <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
                    <div className="text-left lg:text-right">
                      <div className="font-mono text-base font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                        {formatINR(sub.amountPaise, { lang })}
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        / {sub.cycle === 'monthly' ? t('monthly').toLowerCase() : t('yearly').toLowerCase()}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {info.isEligibleToMarkPaid && (
                        <button
                          type="button"
                          onClick={() => paySubscriptionNow(sub.id)}
                          aria-label={`${t('markPaid')} ${sub.name}`}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('markPaid')}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => togglePauseSubscription(sub.id)}
                        aria-label={`${isPaused ? t('resume') : t('pause')} ${sub.name}`}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        {isPaused ? (
                          <>
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('resume')}</span>
                          </>
                        ) : (
                          <>
                            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('pause')}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openSubscriptionModal(sub)}
                        aria-label={`${t('edit')} ${sub.name}`}
                        className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSub(sub)}
                        aria-label={`${t('delete')} ${sub.name}`}
                        className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#BE123C] dark:hover:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={confirmDeleteSub !== null}
        title={t('deleteSubConfirmTitle')}
        body={t('deleteSubConfirmBody', { name: confirmDeleteSub?.name ?? '' })}
        confirmLabel={t('delete')}
        destructive
        onCancel={() => setConfirmDeleteSub(null)}
        onConfirm={() => {
          if (confirmDeleteSub) deleteSubscription(confirmDeleteSub.id);
          setConfirmDeleteSub(null);
        }}
      />
    </div>
  );
};
