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
} from 'lucide-react';
import type { Subscription } from '../domain/types';
import { formatDisplayDate } from '../domain/dates';
import { formatINR } from '../domain/money';
import {
  getSubscriptionRenewalInfo,
  getUnpaidRenewalsDueByMonthEndTotal,
} from '../domain/subscriptions';
import { exportSubscriptionsToCsv } from '../domain/csv';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';
import { downloadTextFile } from '../utils/download';
import { ConfirmDialog } from './ConfirmDialog';

export const SubscriptionsScreen: React.FC = () => {
  const {
    state,
    today,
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

  const enriched = useMemo(() => {
    return state.subscriptions
      .map((sub) => ({
        sub,
        info: getSubscriptionRenewalInfo(sub, today, state.transactions),
      }))
      .sort((a, b) => {
        const order = { overdue: 0, 'due-soon': 1, upcoming: 2, paused: 3 };
        if (order[a.info.urgency] !== order[b.info.urgency]) {
          return order[a.info.urgency] - order[b.info.urgency];
        }
        return a.sub.nextRenewalDate.localeCompare(b.sub.nextRenewalDate);
      });
  }, [state.subscriptions, today, state.transactions]);

  const visibleList = useMemo(() => {
    if (filterTab === 'all') return enriched;
    return enriched.filter((x) => x.sub.status === filterTab);
  }, [enriched, filterTab]);

  const dueThisMonthPaise = useMemo(
    () => getUnpaidRenewalsDueByMonthEndTotal(state.subscriptions, today, state.transactions),
    [state.subscriptions, today, state.transactions]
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {t('subscriptionsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
            {t('subscriptionsSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] bg-white dark:bg-[#15181E] hover:bg-[#EEF1F5] dark:hover:bg-[#1D222C] text-xs sm:text-sm font-medium flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{t('exportCsv')}</span>
          </button>
          <button
            type="button"
            onClick={() => openSubscriptionModal(null)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t('addSubscription')}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:divide-x sm:divide-[#E4E7EC] dark:sm:divide-[#252A34]">
        <div>
          <div className="text-xs font-medium text-[#6B7280] dark:text-[#848E9F]">
            {t('monthlyBurnTitle')}
          </div>
          <div
            data-testid="subs-monthly-burn"
            className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-[#0A875D] dark:text-[#2EE6A6]"
          >
            {formatINR(monthlyBurnPaise, { lang })}
          </div>
          <div className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F] font-mono tabular-nums">
            {t('annualCommitmentLabel', {
              amount: formatINR(yearlyCommitmentPaise, { lang }),
            })}
          </div>
        </div>

        <div className="sm:pl-6">
          <div className="text-xs font-medium text-[#6B7280] dark:text-[#848E9F]">
            {t('unpaidRenewalsLabel')}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums">
            {formatINR(dueThisMonthPaise, { lang })}
          </div>
          <div className="mt-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
            {urgentCount} · {t('upcomingSevenDays')}
          </div>
        </div>

        <div className="sm:pl-6">
          <div className="text-xs font-medium text-[#6B7280] dark:text-[#848E9F]">
            {t('fieldStatus')}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums">
            {activeCount} {t('active')}
          </div>
          <div className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F]">
            {pausedCount} {t('paused')}
          </div>
        </div>
      </section>

      {/* Segmented Filter Control */}
      <div className="flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter subscriptions"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF1F5] dark:bg-[#191D25]"
        >
          {(['all', 'active', 'paused'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={filterTab === tab}
              onClick={() => setFilterTab(tab)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filterTab === tab
                  ? 'bg-white dark:bg-[#2A303C] text-[#10141B] dark:text-[#F3F5F8] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9AA3B2] hover:text-[#10141B] dark:hover:text-[#F3F5F8]'
              }`}
            >
              {tab === 'all' ? t('all') : tab === 'active' ? t('active') : t('paused')}
            </button>
          ))}
        </div>
      </div>

      {/* Subscriptions List */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] overflow-hidden">
        {visibleList.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <h2 className="text-base font-semibold">{t('noSubscriptionsTitle')}</h2>
            <p className="mt-1 text-sm text-[#6B7280] dark:text-[#848E9F] max-w-md mx-auto">
              {t('noSubscriptionsBody')}
            </p>
            <button
              type="button"
              onClick={() => openSubscriptionModal(null)}
              className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-sm font-semibold cursor-pointer"
            >
              {t('addFirstSubscription')}
            </button>
          </div>
        ) : (
          <ul
            data-testid="subscriptions-list"
            className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]"
          >
            {visibleList.map(({ sub, info }) => {
              const isOverdue = info.urgency === 'overdue';
              const isDueSoon = info.urgency === 'due-soon';
              const isPaused = info.urgency === 'paused';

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
                      <h3 className="text-base font-semibold text-[#10141B] dark:text-[#F3F5F8]">
                        {sub.name}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          isOverdue
                            ? 'text-rose-600 dark:text-rose-400'
                            : isDueSoon
                              ? 'text-amber-600 dark:text-amber-400'
                              : isPaused
                                ? 'text-[#6B7280] dark:text-[#848E9F]'
                                : 'text-[#0A875D] dark:text-[#2EE6A6]'
                        }`}
                      >
                        {isOverdue && <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                        {isDueSoon && <Clock className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>{statusText}</span>
                      </span>
                    </div>

                    <div className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{translateCategory(lang, sub.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sub.cycle === 'monthly' ? t('monthly') : t('yearly')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDisplayDate(sub.nextRenewalDate, lang, 'medium')}
                      </span>
                      {sub.cycle === 'yearly' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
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
                      <div className="font-mono text-base font-bold tabular-nums">
                        {formatINR(sub.amountPaise, { lang })}
                      </div>
                      <div className="text-[11px] text-[#6B7280] dark:text-[#848E9F]">
                        / {sub.cycle === 'monthly' ? t('monthly').toLowerCase() : t('yearly').toLowerCase()}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {info.isEligibleToMarkPaid && (
                        <button
                          type="button"
                          onClick={() => paySubscriptionNow(sub.id)}
                          aria-label={`${t('markPaid')} ${sub.name}`}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('markPaid')}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => togglePauseSubscription(sub.id)}
                        aria-label={`${isPaused ? t('resume') : t('pause')} ${sub.name}`}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] hover:bg-[#EEF1F5] dark:hover:bg-[#1E232D] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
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
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#6B7280] hover:text-[#10141B] dark:text-[#9AA3B2] dark:hover:text-[#F3F5F8] hover:bg-[#EEF1F5] dark:hover:bg-[#232833] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSub(sub)}
                        aria-label={`${t('delete')} ${sub.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#6B7280] hover:text-rose-600 dark:text-[#9AA3B2] dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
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
