import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Building2,
  Calculator,
  CalendarClock,
  Download,
  Eye,
  EyeOff,
  FileText,
  Landmark,
  Moon,
  Play,
  Receipt,
  Repeat,
  Search,
  Sun,
  Target,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { searchWorkspaceRecords, type SearchResultKind } from '../domain/search';
import { exportTransactionsToCsv } from '../domain/csv';
import { addDays } from '../domain/dates';
import { formatINR } from '../domain/money';
import { downloadTextFile } from '../utils/download';

const KIND_ICON: Record<SearchResultKind, React.ComponentType<{ className?: string }>> = {
  transaction: ArrowLeftRight,
  account: Landmark,
  subscription: Repeat,
  bill: Receipt,
  goal: Target,
  expense_request: Building2,
  invoice: FileText,
  contact: Users,
};

interface QuickCommand {
  id: string;
  label: string;
  subtitle: string;
  shortcut?: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

export const GlobalSearchModal: React.FC = () => {
  const {
    state,
    today,
    resolvedTheme,
    workspaceMode,
    scopedTransactions,
    privacyBlur,
    searchModalOpen,
    closeSearchModal,
    setActiveScreen,
    setWorkspaceMode,
    setTheme,
    togglePrivacyBlur,
    setTodayOverride,
    startTour,
    openAffordability,
    applyScenarioPreset,
    pushToast,
  } = useApp();

  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchModalOpen) {
      setQuery('');
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [searchModalOpen]);

  const quickCommands = useMemo<QuickCommand[]>(
    () => [
      {
        id: 'cmd-tour',
        label: 'Start 60-Second Guided Product Tour',
        subtitle: 'Interactive 8-step spotlight walkthrough across PACE',
        shortcut: 'Tour',
        keywords: 'tour guide walkthrough demo spotlight showcase',
        icon: Play,
        run: () => {
          closeSearchModal();
          startTour(false);
        },
      },
      {
        id: 'cmd-afford',
        label: 'Open "Can I Afford This?" Simulator',
        subtitle: 'Test a purchase against Safe-to-Spend & category caps before buying',
        shortcut: 'Sim',
        keywords: 'afford simulator purchase budget impact check',
        icon: Calculator,
        run: () => {
          closeSearchModal();
          openAffordability();
        },
      },
      {
        id: 'cmd-theme',
        label: `Switch to ${resolvedTheme === 'dark' ? 'Sovereign Light' : 'Midnight Dark'} Theme`,
        subtitle: 'Toggle workspace visual appearance immediately',
        keywords: 'theme dark light mode appearance',
        icon: resolvedTheme === 'dark' ? Sun : Moon,
        run: () => {
          setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
          closeSearchModal();
        },
      },
      {
        id: 'cmd-privacy',
        label: privacyBlur ? 'Disable Privacy Blur Mode' : 'Enable Privacy Blur Mode',
        subtitle: 'Mask or reveal all monetary figures on screen',
        shortcut: 'Shift+P',
        keywords: 'privacy blur hide mask amounts screen share',
        icon: privacyBlur ? Eye : EyeOff,
        run: () => {
          togglePrivacyBlur();
          closeSearchModal();
        },
      },
      {
        id: 'cmd-timetravel',
        label: 'Time-Travel +7 Days Forward',
        subtitle: `Jump simulated date from ${today} to ${addDays(today, 7)}`,
        shortcut: '+7d',
        keywords: 'time travel date jump forward simulate renew',
        icon: CalendarClock,
        run: () => {
          setTodayOverride(addDays(today, 7));
          closeSearchModal();
        },
      },
      {
        id: 'cmd-crisis',
        label: 'Load Overspend Crisis Scenario',
        subtitle: 'Trigger early overspend warnings & carry-over deficit preview',
        keywords: 'overspend crisis scenario demo alert preset',
        icon: AlertTriangle,
        run: () => {
          applyScenarioPreset('overspend', true);
          closeSearchModal();
        },
      },
      {
        id: 'cmd-workspace',
        label:
          workspaceMode === 'personal'
            ? 'Switch to Business Workspace'
            : 'Switch to Personal Workspace',
        subtitle:
          workspaceMode === 'personal'
            ? 'Open approvals, AR/AP invoices & audit trail'
            : 'Return to Safe-to-Spend, renewals & personal budgets',
        keywords: 'workspace personal business switch mode rbac',
        icon: Building2,
        run: () => {
          setWorkspaceMode(workspaceMode === 'personal' ? 'business' : 'personal');
          closeSearchModal();
        },
      },
      {
        id: 'cmd-export-csv',
        label: `Export ${workspaceMode === 'personal' ? 'Personal' : 'Business'} Transactions CSV`,
        subtitle: `Download ${scopedTransactions.length} scoped records (formula-safe RFC-4180)`,
        keywords: 'export csv download ledger transactions backup',
        icon: Download,
        run: () => {
          const csv = exportTransactionsToCsv(scopedTransactions, { excludeTransfers: true });
          downloadTextFile(
            `pace-${workspaceMode}-transactions-${today}.csv`,
            csv,
            'text/csv;charset=utf-8'
          );
          pushToast({ message: 'Transactions CSV downloaded.', tone: 'success' });
          closeSearchModal();
        },
      },
    ],
    [
      resolvedTheme,
      privacyBlur,
      today,
      workspaceMode,
      scopedTransactions,
      closeSearchModal,
      startTour,
      openAffordability,
      setTheme,
      togglePrivacyBlur,
      setTodayOverride,
      applyScenarioPreset,
      setWorkspaceMode,
      pushToast,
    ]
  );

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return quickCommands;
    return quickCommands.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(q) ||
        cmd.subtitle.toLowerCase().includes(q) ||
        cmd.keywords.includes(q)
    );
  }, [quickCommands, query]);

  const recordResults = useMemo(
    () => (query.trim() ? searchWorkspaceRecords(state, query, workspaceMode, 16) : []),
    [state, query, workspaceMode]
  );

  const totalSelectable = filteredCommands.length + recordResults.length;

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!searchModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeSearchModal();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((prev) => (totalSelectable > 0 ? (prev + 1) % totalSelectable : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((prev) =>
          totalSelectable > 0 ? (prev - 1 + totalSelectable) % totalSelectable : 0
        );
      } else if (e.key === 'Enter' && totalSelectable > 0) {
        e.preventDefault();
        if (activeIdx < filteredCommands.length) {
          filteredCommands[activeIdx]?.run();
        } else {
          const rec = recordResults[activeIdx - filteredCommands.length];
          if (rec) {
            setActiveScreen(rec.targetScreen);
            closeSearchModal();
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    searchModalOpen,
    closeSearchModal,
    totalSelectable,
    activeIdx,
    filteredCommands,
    recordResults,
    setActiveScreen,
  ]);

  if (!searchModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#090C14]/70 p-4 pt-14 sm:pt-20 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette and global search"
      onClick={closeSearchModal}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xl dark:border-[#1E293B] dark:bg-[#111623]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#E6E4DD] px-4 py-3.5 dark:border-[#1E293B]">
          <Search className="h-5 w-5 shrink-0 text-[#4338CA] dark:text-[#818CF8]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Run a command or search transactions, subscriptions, accounts, invoices..."
            className="w-full bg-transparent text-sm text-[#0F172A] outline-none placeholder:text-[#64748B] dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8]"
          />
          <kbd className="hidden sm:inline-flex items-center rounded-md border border-[#E6E4DD] dark:border-[#232F46] px-1.5 py-0.5 font-mono text-[10px] text-[#64748B]">
            ESC
          </kbd>
          <button
            type="button"
            onClick={closeSearchModal}
            aria-label="Close command palette"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F2F1EC] dark:text-[#94A3B8] dark:hover:bg-[#171F30] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[440px] overflow-y-auto p-2 space-y-3">
          {filteredCommands.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                Quick Actions
              </div>
              <div className="space-y-0.5">
                {filteredCommands.map((cmd, idx) => {
                  const Icon = cmd.icon;
                  const selected = idx === activeIdx;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={cmd.run}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                        selected
                          ? 'bg-[#EEF2FF] dark:bg-[#6366F1]/20'
                          : 'hover:bg-[#F8F7F4] dark:hover:bg-[#171F30]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4338CA] dark:bg-[#6366F1]/15 dark:text-[#A5B4FC]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            {cmd.label}
                          </div>
                          <div className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">
                            {cmd.subtitle}
                          </div>
                        </div>
                      </div>
                      {cmd.shortcut && (
                        <kbd className="shrink-0 rounded-md border border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                          {cmd.shortcut}
                        </kbd>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {query.trim() && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                {workspaceMode === 'personal' ? 'Personal' : 'Business'} Workspace Records ({recordResults.length})
              </div>
              {recordResults.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                  No matching {workspaceMode} records for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                <div className="space-y-0.5">
                  {recordResults.map((item, idx) => {
                    const Icon = KIND_ICON[item.kind];
                    const combinedIdx = filteredCommands.length + idx;
                    const selected = combinedIdx === activeIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIdx(combinedIdx)}
                        onClick={() => {
                          setActiveScreen(item.targetScreen);
                          closeSearchModal();
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                          selected
                            ? 'bg-[#EEF2FF] dark:bg-[#6366F1]/20'
                            : 'hover:bg-[#F8F7F4] dark:hover:bg-[#171F30]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F2F1EC] text-[#4338CA] dark:bg-[#171F30] dark:text-[#A5B4FC]">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                              {item.title}
                            </div>
                            <div className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">
                              {item.subtitle}
                            </div>
                          </div>
                        </div>
                        {typeof item.amountPaise === 'number' && (
                          <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
                            {formatINR(item.amountPaise, { lang: state.preferences.language })}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#E6E4DD] dark:border-[#1E293B] bg-[#F8F7F4] dark:bg-[#0D121F] px-4 py-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          <span>Scoped to {workspaceMode.toUpperCase()} workspace</span>
          <span>↑↓ Navigate · ↵ Select · Esc Close</span>
        </div>
      </div>
    </div>
  );
};
