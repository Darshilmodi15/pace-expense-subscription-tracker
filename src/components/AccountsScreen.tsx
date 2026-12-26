import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Landmark,
  Plus,
  Scale,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import type { Account, AccountKind } from '../domain/types';
import {
  formatINR,
  formatSignedPaiseForInput,
  parseRupeesInput,
  parseSignedRupeesInput,
} from '../domain/money';
import { checkEntitlement, PLAN_DEFINITIONS } from '../domain/entitlements';
import { useApp } from '../contexts/AppContext';
import { ConfirmDialog } from './ConfirmDialog';

const KIND_LABELS: Record<AccountKind, string> = {
  bank: 'Bank Account',
  cash: 'Cash Wallet',
  credit_card: 'Credit Card',
  investment: 'Investment',
};

const KIND_ICON: Record<AccountKind, React.ComponentType<{ className?: string }>> = {
  bank: Landmark,
  cash: Wallet,
  credit_card: CreditCard,
  investment: Building2,
};

export const AccountsScreen: React.FC = () => {
  const {
    state,
    today,
    workspaceMode,
    accountsOverview,
    saveAccount,
    deleteAccount,
    reconcileAccount,
    recordAccountTransfer,
    setPlanPreview,
    t,
  } = useApp();

  const lang = state.preferences.language;
  const plan = PLAN_DEFINITIONS[state.planId];
  const unlimitedCheck = checkEntitlement(state.planId, 'unlimited_accounts');
  const atAccountLimit =
    !unlimitedCheck.allowed && accountsOverview.summaries.length >= plan.maxAccounts;

  // Add/Edit Account modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('');
  const [kind, setKind] = useState<AccountKind>('bank');
  const [openingRaw, setOpeningRaw] = useState('');
  const [accError, setAccError] = useState<string | null>(null);

  // Transfer modal
  const [transferOpen, setTransferOpen] = useState(false);
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [xferAmountRaw, setXferAmountRaw] = useState('');
  const [xferDate, setXferDate] = useState(today);
  const [xferNote, setXferNote] = useState('');
  const [xferError, setXferError] = useState<string | null>(null);

  // Reconcile modal
  const [reconciling, setReconciling] = useState<Account | null>(null);
  const [statementRaw, setStatementRaw] = useState('');
  const [recError, setRecError] = useState<string | null>(null);

  // Confirm delete dialog
  const [confirmDeleteAcc, setConfirmDeleteAcc] = useState<Account | null>(null);

  // Escape key dismissal for open modals
  useEffect(() => {
    if (!modalOpen && !transferOpen && !reconciling) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
        setTransferOpen(false);
        setReconciling(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, transferOpen, reconciling]);

  const openNewAccount = () => {
    setEditing(null);
    setName('');
    setInstitution('');
    setKind('bank');
    setOpeningRaw('0');
    setAccError(null);
    setModalOpen(true);
  };

  const openEditAccount = (acc: Account) => {
    setEditing(acc);
    setName(acc.name);
    setInstitution(acc.institution);
    setKind(acc.kind);
    setOpeningRaw(formatSignedPaiseForInput(acc.openingBalancePaise));
    setAccError(null);
    setModalOpen(true);
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setAccError('Enter an account name.');
      return;
    }
    const parsed = parseSignedRupeesInput(openingRaw.trim() || '0');
    if (parsed === null) {
      setAccError('Enter a valid numeric opening balance (negative allowed for credit cards, e.g. -4200).');
      return;
    }
    saveAccount(
      {
        name: name.trim(),
        institution: institution.trim() || KIND_LABELS[kind],
        kind,
        openingBalancePaise: parsed,
        workspace: workspaceMode,
      },
      editing?.id
    );
    setModalOpen(false);
  };

  const openTransfer = () => {
    const list = accountsOverview.summaries;
    setFromId(list[0]?.account.id ?? '');
    setToId(list[1]?.account.id ?? '');
    setXferAmountRaw('');
    setXferDate(today);
    setXferNote('');
    setXferError(null);
    setTransferOpen(true);
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromId || !toId) {
      setXferError('Select both source and destination accounts.');
      return;
    }
    if (fromId === toId) {
      setXferError('Source and destination accounts must be different.');
      return;
    }
    const amountPaise = parseRupeesInput(xferAmountRaw, false);
    if (!amountPaise || amountPaise <= 0) {
      setXferError(t('errPositiveAmount'));
      return;
    }
    const ok = recordAccountTransfer({
      fromAccountId: fromId,
      toAccountId: toId,
      amountPaise,
      date: xferDate,
      note: xferNote,
    });
    if (ok) setTransferOpen(false);
  };

  const handleReconcileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reconciling) return;
    const parsed = parseSignedRupeesInput(statementRaw);
    if (parsed === null) {
      setRecError('Enter a valid numeric statement balance (negative allowed for credit cards).');
      return;
    }
    reconcileAccount(reconciling.id, parsed);
    setReconciling(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {t('accountsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            {t('accountsSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={accountsOverview.summaries.length < 2}
            onClick={openTransfer}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#1E293B] bg-white dark:bg-[#111623] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <ArrowLeftRight className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" />
            <span>{t('recordTransfer')}</span>
          </button>
          <button
            type="button"
            disabled={atAccountLimit}
            onClick={openNewAccount}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{t('addAccount')}</span>
          </button>
        </div>
      </div>

      {atAccountLimit && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 p-4 text-xs text-[#B45309] dark:text-[#FBBF24]">
          <span>
            Free tier preview includes up to {plan.maxAccounts} accounts. Switch preview tier to
            Personal Pro or Business for unlimited accounts.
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

      {/* Net Worth Strip */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total Liquid Assets</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#047857] dark:text-[#34D399] monetary-value">
            {formatINR(accountsOverview.totalAssetsPaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Credit / Liabilities</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#BE123C] dark:text-[#FB7185] monetary-value">
            {formatINR(accountsOverview.totalLiabilitiesPaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Net Tracked Position</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
            {formatINR(accountsOverview.netWorthPaise, { lang })}
          </div>
        </div>
      </section>

      {/* Account Cards */}
      {accountsOverview.summaries.length === 0 ? (
        <div className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-12 text-center">
          <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
            No accounts tracked in this {workspaceMode} workspace yet.
          </p>
          <button
            type="button"
            onClick={openNewAccount}
            className="mt-4 min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] dark:bg-[#6366F1] text-white text-sm font-semibold cursor-pointer"
          >
            Add First Account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {accountsOverview.summaries.map((item) => {
            const Icon = KIND_ICON[item.account.kind];
            const disc = item.reconciliationDiscrepancyPaise;
            const isReconciled = disc === 0;
            return (
              <div
                key={item.account.id}
                className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA] dark:bg-[#6366F1]/16 dark:text-[#A5B4FC]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-sm font-bold truncate text-[#0F172A] dark:text-[#F8FAFC]">
                          {item.account.name}
                        </h2>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                          {item.account.institution} · {KIND_LABELS[item.account.kind]}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAcc(item.account)}
                      aria-label={`Delete ${item.account.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#64748B] hover:bg-rose-50 hover:text-[#BE123C] dark:hover:bg-rose-950/30 dark:hover:text-[#FB7185] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4">
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Current Derived Balance
                    </div>
                    <div
                      className={`mt-1 font-mono text-2xl font-bold tabular-nums monetary-value ${
                        item.currentBalancePaise < 0
                          ? 'text-[#BE123C] dark:text-[#FB7185]'
                          : 'text-[#0F172A] dark:text-[#F8FAFC]'
                      }`}
                    >
                      {formatINR(item.currentBalancePaise, { lang })}
                    </div>
                    <div className="mt-1.5 flex items-center gap-3 text-xs font-mono text-[#64748B] dark:text-[#94A3B8] monetary-value">
                      <span>In +{formatINR(item.inflowPaise, { lang })}</span>
                      <span>·</span>
                      <span>Out -{formatINR(item.outflowPaise, { lang })}</span>
                    </div>
                  </div>

                  {disc !== null && (
                    <div className="mt-3 pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B] text-xs flex items-center justify-between gap-2">
                      <span className="text-[#64748B] dark:text-[#94A3B8]">
                        Statement ({item.account.lastReconciledDate})
                      </span>
                      {isReconciled ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#047857] dark:text-[#34D399]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Matched</span>
                        </span>
                      ) : (
                        <span className="font-mono font-semibold text-[#B45309] dark:text-[#FBBF24] monetary-value">
                          Diff {formatINR(disc, { lang, showSign: true })}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B]">
                  <button
                    type="button"
                    aria-label={`${t('reconcile')} ${item.account.name}`}
                    onClick={() => {
                      setReconciling(item.account);
                      setStatementRaw(formatSignedPaiseForInput(item.currentBalancePaise));
                      setRecError(null);
                    }}
                    className="flex-1 min-h-[38px] rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Scale className="h-3.5 w-3.5 text-[#4338CA] dark:text-[#818CF8]" />
                    <span>{t('reconcile')}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`${t('edit')} ${item.account.name}`}
                    onClick={() => openEditAccount(item.account)}
                    className="min-h-[38px] px-3.5 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] cursor-pointer"
                  >
                    {t('edit')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Account Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C14]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E6E4DD] dark:border-[#1E293B]">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {editing ? 'Edit Account' : t('addAccount')}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t('close')}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAccount} className="mt-4 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="acc-name"
                  className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1"
                >
                  Account Name
                </label>
                <input
                  id="acc-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setAccError(null);
                  }}
                  placeholder="e.g., SBI Salary Savings"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="acc-kind"
                    className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1"
                  >
                    Type
                  </label>
                  <select
                    id="acc-kind"
                    value={kind}
                    onChange={(e) => setKind(e.target.value as AccountKind)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    <option value="bank">Bank Account</option>
                    <option value="cash">Cash Wallet</option>
                    <option value="credit_card">Credit Card</option>
                    <option value="investment">Investment</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="acc-opening"
                    className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1"
                  >
                    Opening Balance (INR)
                  </label>
                  <input
                    id="acc-opening"
                    type="text"
                    inputMode="decimal"
                    value={openingRaw}
                    onChange={(e) => {
                      setOpeningRaw(e.target.value);
                      setAccError(null);
                    }}
                    placeholder="-4200 or 25000"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="acc-institution"
                  className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1"
                >
                  Institution
                </label>
                <input
                  id="acc-institution"
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="e.g., HDFC Bank"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              {accError && (
                <p role="alert" className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
                  {accError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold cursor-pointer"
                >
                  Save Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {transferOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C14]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setTransferOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E6E4DD] dark:border-[#1E293B]">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {t('recordTransfer')}
              </h2>
              <button
                type="button"
                onClick={() => setTransferOpen(false)}
                aria-label={t('close')}
                className="p-1.5 rounded-lg text-[#64748B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Transfers move funds between accounts without double-counting as income or expenses.
            </p>

            <form onSubmit={handleTransferSubmit} className="mt-4 space-y-3.5" noValidate>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                    From Account
                  </label>
                  <select
                    value={fromId}
                    onChange={(e) => {
                      setFromId(e.target.value);
                      setXferError(null);
                    }}
                    className="w-full min-h-[42px] px-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    {accountsOverview.summaries.map((s) => (
                      <option key={s.account.id} value={s.account.id}>
                        {s.account.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                    To Account
                  </label>
                  <select
                    value={toId}
                    onChange={(e) => {
                      setToId(e.target.value);
                      setXferError(null);
                    }}
                    className="w-full min-h-[42px] px-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    {accountsOverview.summaries.map((s) => (
                      <option key={s.account.id} value={s.account.id}>
                        {s.account.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                    Amount (INR)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={xferAmountRaw}
                    onChange={(e) => {
                      setXferAmountRaw(e.target.value);
                      setXferError(null);
                    }}
                    placeholder="5000"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={xferDate}
                    onChange={(e) => setXferDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                  Note
                </label>
                <input
                  type="text"
                  value={xferNote}
                  onChange={(e) => setXferNote(e.target.value)}
                  placeholder="e.g., Card bill payment or ATM cash withdrawal"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              {xferError && (
                <p role="alert" className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
                  {xferError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTransferOpen(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold cursor-pointer"
                >
                  {t('recordTransfer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reconcile Modal */}
      {reconciling && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C14]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setReconciling(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Reconcile {reconciling.name}
            </h2>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Enter your latest bank or card statement balance (negative allowed for credit cards) to
              verify against PACE&apos;s derived ledger.
            </p>
            <form onSubmit={handleReconcileSubmit} className="mt-4 space-y-4" noValidate>
              <div>
                <label className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                  Statement Balance (INR)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={statementRaw}
                  onChange={(e) => {
                    setStatementRaw(e.target.value);
                    setRecError(null);
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              {recError && (
                <p role="alert" className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
                  {recError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReconciling(null)}
                  className="min-h-[40px] px-4 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Reconciliation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteAcc !== null}
        title="Delete Account?"
        body={`Remove "${confirmDeleteAcc?.name ?? ''}"? Linked transactions will be preserved as unassigned.`}
        confirmLabel={t('delete')}
        destructive
        onCancel={() => setConfirmDeleteAcc(null)}
        onConfirm={() => {
          if (confirmDeleteAcc) deleteAccount(confirmDeleteAcc.id);
          setConfirmDeleteAcc(null);
        }}
      />
    </div>
  );
};
