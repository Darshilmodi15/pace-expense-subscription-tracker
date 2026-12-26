import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  FileText,
  Landmark,
  Receipt,
  Repeat,
  Search,
  Target,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { searchWorkspaceRecords, type SearchResultKind } from '../domain/search';
import { formatINR } from '../domain/money';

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

export const GlobalSearchModal: React.FC = () => {
  const {
    state,
    workspaceMode,
    searchModalOpen,
    closeSearchModal,
    setActiveScreen,
  } = useApp();

  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchModalOpen) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [searchModalOpen]);

  useEffect(() => {
    if (!searchModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSearchModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchModalOpen, closeSearchModal]);

  const results = useMemo(
    () => searchWorkspaceRecords(state, query, workspaceMode, 20),
    [state, query, workspaceMode]
  );

  if (!searchModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 p-4 pt-16 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Global workspace search"
      onClick={closeSearchModal}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#DCE2EA] bg-white shadow-2xl dark:border-[#242B36] dark:bg-[#13171E]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#E5E9F0] px-4 py-3.5 dark:border-[#222832]">
          <Search className="h-5 w-5 shrink-0 text-[#6B7280] dark:text-[#8E99AA]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              workspaceMode === 'personal'
                ? 'Search transactions, accounts, subscriptions, bills, or goals...'
                : 'Search business transactions, approvals, invoices, customers, or vendors...'
            }
            className="w-full bg-transparent text-sm text-[#10141B] outline-none placeholder:text-[#8E99AA] dark:text-[#F3F5F8]"
          />
          <button
            type="button"
            onClick={closeSearchModal}
            aria-label="Close global search"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#EEF1F5] dark:text-[#8E99AA] dark:hover:bg-[#1C222D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {!query.trim() ? (
            <div className="px-4 py-8 text-center text-xs text-[#6B7280] dark:text-[#8E99AA]">
              Scoped to <strong className="uppercase">{workspaceMode}</strong> workspace. Type to
              search records instantly.
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[#6B7280] dark:text-[#8E99AA]">
              No matching records found in your {workspaceMode} workspace for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((item) => {
                const Icon = KIND_ICON[item.kind];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveScreen(item.targetScreen);
                      closeSearchModal();
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition hover:bg-[#F3F5F8] dark:hover:bg-[#1B212B]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E7F7F0] text-[#0A875D] dark:bg-[#162721] dark:text-[#2EE6A6]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-[#10141B] dark:text-[#F3F5F8]">
                          {item.title}
                        </div>
                        <div className="truncate text-xs text-[#5C6675] dark:text-[#8E99AA]">
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    {typeof item.amountPaise === 'number' && (
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#10141B] dark:text-[#F3F5F8]">
                        {formatINR(item.amountPaise, { lang: state.preferences.language })}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
