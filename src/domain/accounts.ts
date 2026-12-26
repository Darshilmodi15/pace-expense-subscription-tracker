import type { Account, Transaction, WorkspaceMode } from './types';

export interface AccountBalanceSummary {
  account: Account;
  currentBalancePaise: number;
  inflowPaise: number;
  outflowPaise: number;
  transactionCount: number;
  reconciliationDiscrepancyPaise: number | null; // statement - calculated (0 = reconciled)
}

export interface WorkspaceAccountsOverview {
  summaries: AccountBalanceSummary[];
  totalAssetsPaise: number;
  totalLiabilitiesPaise: number; // positive integer representing credit card debt owed
  netWorthPaise: number;
}

/**
 * Derives account balances from openingBalancePaise + all transactions linked to the account.
 * Internal transfers debit `accountId` and credit `transferToAccountId` without affecting income or expense totals.
 */
export function calculateAccountBalances(
  accounts: Account[],
  transactions: Transaction[],
  workspace?: WorkspaceMode
): WorkspaceAccountsOverview {
  const scopedAccounts = workspace
    ? accounts.filter((a) => a.workspace === workspace)
    : accounts;

  const balanceMap = new Map<
    string,
    { balance: number; inflow: number; outflow: number; count: number }
  >();

  for (const acc of scopedAccounts) {
    balanceMap.set(acc.id, {
      balance: acc.openingBalancePaise,
      inflow: 0,
      outflow: 0,
      count: 0,
    });
  }

  for (const tx of transactions) {
    if (tx.type === 'income' && tx.accountId) {
      const entry = balanceMap.get(tx.accountId);
      if (entry) {
        entry.balance += tx.amountPaise;
        entry.inflow += tx.amountPaise;
        entry.count += 1;
      }
    } else if (tx.type === 'expense' && tx.accountId) {
      const entry = balanceMap.get(tx.accountId);
      if (entry) {
        entry.balance -= tx.amountPaise;
        entry.outflow += tx.amountPaise;
        entry.count += 1;
      }
    } else if (tx.type === 'transfer') {
      if (tx.accountId) {
        const fromEntry = balanceMap.get(tx.accountId);
        if (fromEntry) {
          fromEntry.balance -= tx.amountPaise;
          fromEntry.outflow += tx.amountPaise;
          fromEntry.count += 1;
        }
      }
      if (tx.transferToAccountId) {
        const toEntry = balanceMap.get(tx.transferToAccountId);
        if (toEntry) {
          toEntry.balance += tx.amountPaise;
          toEntry.inflow += tx.amountPaise;
          toEntry.count += 1;
        }
      }
    }
  }

  let totalAssetsPaise = 0;
  let totalLiabilitiesPaise = 0;

  const summaries: AccountBalanceSummary[] = scopedAccounts.map((account) => {
    const entry = balanceMap.get(account.id) ?? {
      balance: account.openingBalancePaise,
      inflow: 0,
      outflow: 0,
      count: 0,
    };

    if (entry.balance >= 0) {
      totalAssetsPaise += entry.balance;
    } else {
      totalLiabilitiesPaise += Math.abs(entry.balance);
    }

    const reconciliationDiscrepancyPaise =
      typeof account.reconciledBalancePaise === 'number'
        ? account.reconciledBalancePaise - entry.balance
        : null;

    return {
      account,
      currentBalancePaise: entry.balance,
      inflowPaise: entry.inflow,
      outflowPaise: entry.outflow,
      transactionCount: entry.count,
      reconciliationDiscrepancyPaise,
    };
  });

  return {
    summaries,
    totalAssetsPaise,
    totalLiabilitiesPaise,
    netWorthPaise: totalAssetsPaise - totalLiabilitiesPaise,
  };
}

export function validateTransferInput(params: {
  fromAccountId: string;
  toAccountId: string;
  amountPaise: number;
}): { ok: true } | { ok: false; reason: string } {
  if (!params.fromAccountId || !params.toAccountId) {
    return { ok: false, reason: 'Select both a source and destination account.' };
  }
  if (params.fromAccountId === params.toAccountId) {
    return { ok: false, reason: 'Source and destination accounts must be different.' };
  }
  if (!Number.isInteger(params.amountPaise) || params.amountPaise <= 0) {
    return { ok: false, reason: 'Transfer amount must be greater than zero.' };
  }
  return { ok: true };
}
