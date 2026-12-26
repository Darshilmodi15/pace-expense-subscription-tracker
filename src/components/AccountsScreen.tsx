import React, { useState } from 'react';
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
import { formatINR, parseRupeesInput } from '../domain/money';
import { checkEntitlement, PLAN_DEFINITIONS } from '../domain/entitlements';
import { useApp } from '../contexts/AppContext';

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

  // Reconcile modal
  const [reconciling, setReconciling] = useState<Account | null>(null);
  const [statementRaw, setStatementRaw] = useState('');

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
    setOpeningRaw(String(acc.openingBalancePaise / 100));
    setAccError(null);
    setModalOpen(true);
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setAccError('Enter an account name.');
      return;
    }
    const parsed = parseRupeesInput(openingRaw || '0', true);
    if (parsed === null) {
      setAccError('Enter a valid numeric opening balance (may be negative for credit cards).');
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
    setTransferOpen(true);
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountPaise = parseRupeesInput(xferAmountRaw, false);
    if (!amountPaise || amountPaise <= 0) return;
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
    const parsed = parseRupeesInput(statementRaw, true);
    if (parsed === null) return;
    reconcileAccount(reconciling.id, parsed);
    setReconciling(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Accounts &amp; Transfers
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
            Track balances, record internal transfers without double-counting, and reconcile
            against statements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={accountsOverview.summaries.length < 2}
            onClick={openTransfer}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DCE2EA] dark:border-[#2C323E] bg-white dark:bg-[#15181E] hover:bg-[#EEF1F5] dark:hover:bg-[#1D222C] text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>Record Transfer</span>
          </button>
          <button
            type="button"
            disabled={atAccountLimit}
            onClick={openNewAccount}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Add Account</span>
          </button>
        </div>
      </div>

      {atAccountLimit && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200">
          <span>
            Free tier preview includes up to {plan.maxAccounts} accounts. Switch preview tier to
            Personal Pro or Business for unlimited accounts.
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

      {/* Net Worth Strip */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Total Liquid Assets</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0A875D] dark:text-[#2EE6A6]">
            {formatINR(accountsOverview.totalAssetsPaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Credit / Liabilities</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {formatINR(accountsOverview.totalLiabilitiesPaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Net Tracked Position</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {formatINR(accountsOverview.netWorthPaise, { lang })}
          </div>
        </div>
      </section>

      {/* Account Cards */}
      {accountsOverview.summaries.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-12 text-center">
          <p className="text-sm text-[#4B5563] dark:text-[#9AA3B2]">
            No accounts tracked in this {workspaceMode} workspace yet.
          </p>
          <button
            type="button"
            onClick={openNewAccount}
            className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-sm font-semibold cursor-pointer"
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
                className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E7F7F0] text-[#0A875D] dark:bg-[#172822] dark:text-[#2EE6A6]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-sm font-bold truncate">{item.account.name}</h2>
                        <p className="text-xs text-[#6B7280] dark:text-[#848E9F] truncate">
                          {item.account.institution} · {KIND_LABELS[item.account.kind]}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteAccount(item.account.id)}
                      aria-label={`Delete ${item.account.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6B7280] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4">
                    <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                      Current Derived Balance
                    </div>
                    <div
                      className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                        item.currentBalancePaise < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-[#10141B] dark:text-[#F3F5F8]'
                      }`}
                    >
                      {formatINR(item.currentBalancePaise, { lang })}
                    </div>
                    <div className="mt-1.5 flex items-center gap-3 text-xs font-mono text-[#6B7280] dark:text-[#848E9F]">
                      <span>In +{formatINR(item.inflowPaise, { lang })}</span>
                      <span>·</span>
                      <span>Out -{formatINR(item.outflowPaise, { lang })}</span>
                    </div>
                  </div>

                  {disc !== null && (
                    <div className="mt-3 pt-3 border-t border-[#E4E7EC] dark:border-[#252A34] text-xs flex items-center justify-between gap-2">
                      <span className="text-[#6B7280] dark:text-[#848E9F]">
                        Statement ({item.account.lastReconciledDate})
                      </span>
                      {isReconciled ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0A875D] dark:text-[#2EE6A6]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Matched</span>
                        </span>
                      ) : (
                        <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                          Diff {formatINR(disc, { lang, showSign: true })}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#E4E7EC] dark:border-[#252A34]">
                  <button
                    type="button"
                    onClick={() => {
                      setReconciling(item.account);
                      setStatementRaw(String(item.currentBalancePaise / 100));
                    }}
                    className="flex-1 min-h-[38px] rounded-lg border border-[#DCE2EA] dark:border-[#2C323E] text-xs font-semibold hover:bg-[#F3F5F8] dark:hover:bg-[#1E242E] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Scale className="h-3.5 w-3.5" />
                    <span>Reconcile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditAccount(item.account)}
                    className="min-h-[38px] px-3 rounded-lg border border-[#DCE2EA] dark:border-[#2C323E] text-xs font-semibold hover:bg-[#F3F5F8] dark:hover:bg-[#1E242E] cursor-pointer"
                  >
                    Edit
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E7EC] dark:border-[#252A34]">
              <h2 className="font-display text-lg font-bold">
                {editing ? 'Edit Account' : 'Add Account'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#EEF1F5] dark:hover:bg-[#1F2530]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAccount} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Account Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., SBI Salary Savings"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Type</label>
                  <select
                    value={kind}
                    onChange={(e) => setKind(e.target.value as AccountKind)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                  >
                    <option value="bank">Bank Account</option>
                    <option value="cash">Cash Wallet</option>
                    <option value="credit_card">Credit Card</option>
                    <option value="investment">Investment</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Opening Balance (INR)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={openingRaw}
                    onChange={(e) => setOpeningRaw(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Institution</label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="e.g., HDFC Bank"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                />
              </div>
              {accError && <p className="text-xs text-rose-500">{accError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#DCE2EA] dark:border-[#2C323E] text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-sm font-semibold"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setTransferOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E7EC] dark:border-[#252A34]">
              <h2 className="font-display text-lg font-bold">Record Internal Transfer</h2>
              <button
                type="button"
                onClick={() => setTransferOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-[#6B7280]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-[#6B7280] dark:text-[#848E9F]">
              Transfers move funds between accounts without double-counting as income or expenses.
            </p>

            <form onSubmit={handleTransferSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">From Account</label>
                  <select
                    value={fromId}
                    onChange={(e) => setFromId(e.target.value)}
                    className="w-full min-h-[42px] px-2.5 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-xs"
                  >
                    {accountsOverview.summaries.map((s) => (
                      <option key={s.account.id} value={s.account.id}>
                        {s.account.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">To Account</label>
                  <select
                    value={toId}
                    onChange={(e) => setToId(e.target.value)}
                    className="w-full min-h-[42px] px-2.5 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-xs"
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
                  <label className="block text-xs font-semibold mb-1">Amount (INR)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={xferAmountRaw}
                    onChange={(e) => setXferAmountRaw(e.target.value)}
                    placeholder="5000"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Date</label>
                  <input
                    type="date"
                    value={xferDate}
                    onChange={(e) => setXferDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Note</label>
                <input
                  type="text"
                  value={xferNote}
                  onChange={(e) => setXferNote(e.target.value)}
                  placeholder="e.g., Card bill payment or ATM cash withdrawal"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTransferOpen(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#DCE2EA] dark:border-[#2C323E] text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-sm font-semibold"
                >
                  Record Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reconcile Modal */}
      {reconciling && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setReconciling(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-bold">Reconcile {reconciling.name}</h2>
            <p className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F]">
              Enter your latest bank or card statement balance to verify against PACE&apos;s derived
              ledger.
            </p>
            <form onSubmit={handleReconcileSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Statement Balance (INR)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={statementRaw}
                  onChange={(e) => setStatementRaw(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReconciling(null)}
                  className="min-h-[40px] px-4 rounded-xl border border-[#DCE2EA] dark:border-[#2C323E] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl bg-[#0A875D] dark:bg-[#2EE6A6] text-white dark:text-[#062017] text-xs font-semibold"
                >
                  Save Reconciliation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
