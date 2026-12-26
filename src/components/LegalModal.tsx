import React, { useEffect } from 'react';
import { X, ShieldAlert } from 'lucide-react';

export type LegalDocKey =
  | 'privacy'
  | 'terms'
  | 'cookies'
  | 'retention'
  | 'security';

interface LegalModalProps {
  docKey: LegalDocKey | null;
  onClose: () => void;
  onSelectDoc: (key: LegalDocKey) => void;
}

const LEGAL_DOCS: Record<
  LegalDocKey,
  { title: string; updated: string; sections: Array<{ heading: string; body: string }> }
> = {
  privacy: {
    title: 'Privacy Policy (Draft)',
    updated: 'Draft — Pending Legal Review',
    sections: [
      {
        heading: '1. Local-First Demo Data Handling',
        body: 'In this Demo-ready release, all transactions, budgets, accounts, subscriptions, savings goals, and business workspace records are stored exclusively in your browser localStorage. PACE does not transmit your financial entries to an external server or third-party analytics tracker.',
      },
      {
        heading: '2. Planned Cloud Architecture',
        body: 'When PACE transitions to a hosted multi-tenant backend, personal and organizational records will be encrypted in transit (TLS 1.3) and at rest, with tenant-scoped PostgreSQL Row-Level Security and user-initiated data export and deletion workflows.',
      },
      {
        heading: '3. Data Control & Portability',
        body: 'You can export your complete dataset in JSON, CSV, or PDF format at any time from Settings or Reports, and clear all browser-stored records instantly.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service (Draft)',
    updated: 'Draft — Pending Legal Review',
    sections: [
      {
        heading: '1. Product Scope & Disclaimer',
        body: 'PACE provides cash-flow tracking, budgeting, subscription monitoring, forecasting, and business workflow tools for informational planning. PACE does not provide regulated investment, tax, legal, or accounting advice.',
      },
      {
        heading: '2. Demo Preview Status',
        body: 'Pricing tiers shown on this site illustrate planned freemium packaging. No real payment collection, card processing, or binding commercial subscription occurs inside this local preview.',
      },
      {
        heading: '3. User Responsibility',
        body: 'Because data in this preview resides in your browser storage, clearing browser site data removes local records unless you export a JSON backup first.',
      },
    ],
  },
  cookies: {
    title: 'Cookie & Storage Policy (Draft)',
    updated: 'Draft — Pending Legal Review',
    sections: [
      {
        heading: '1. Essential Browser Storage Only',
        body: 'PACE uses browser localStorage solely to persist your workspace records, theme preference, font size, language selection, and active workspace mode.',
      },
      {
        heading: '2. Zero Advertising Trackers',
        body: 'This application sets no third-party advertising cookies, cross-site tracking pixels, or behavioral profiling scripts.',
      },
    ],
  },
  retention: {
    title: 'Data Retention Policy (Draft)',
    updated: 'Draft — Pending Legal Review',
    sections: [
      {
        heading: '1. Local Storage Retention',
        body: 'Your local preview records remain in your browser until you explicitly use "Clear all data" in Settings or clear your browser storage.',
      },
      {
        heading: '2. Audit Log Integrity',
        body: 'Within the Business workspace preview, approval decisions and invoice settlements append immutable audit log entries to help evaluate financial governance workflows.',
      },
    ],
  },
  security: {
    title: 'Security & Architecture Overview',
    updated: 'Current Release: Demo-ready Frontend',
    sections: [
      {
        heading: '1. What Is Implemented Today',
        body: 'Strict schema validation on load, non-destructive corrupt-storage protection, integer paise monetary arithmetic, date-only IST calculations, client-side RBAC approval rules (blocking self-approval), and workspace-scoped search isolation.',
      },
      {
        heading: '2. Production Backend Requirements (Not Yet Deployed)',
        body: 'Production multi-user deployment requires server-side authentication (OIDC/SAML SSO + MFA), PostgreSQL with Row-Level Security tenant isolation, server-enforced RBAC & immutable audit storage, Stripe/Razorpay webhook-verified billing, and independent legal/compliance review.',
      },
    ],
  },
};

export const LegalModal: React.FC<LegalModalProps> = ({ docKey, onClose, onSelectDoc }) => {
  useEffect(() => {
    if (!docKey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [docKey, onClose]);

  if (!docKey) return null;
  const doc = LEGAL_DOCS[docKey];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C14]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xl dark:border-[#1E293B] dark:bg-[#111623]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6E4DD] px-6 py-4 dark:border-[#1E293B]">
          <div>
            <h2
              id="legal-modal-title"
              className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              {doc.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">{doc.updated}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal document"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#64748B] transition hover:bg-[#F2F1EC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#171F30] dark:hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#E6E4DD] bg-[#F8F7F4] px-6 py-2.5 dark:border-[#1E293B] dark:bg-[#0D121F]">
          {(Object.keys(LEGAL_DOCS) as LegalDocKey[]).map((key) => {
            const active = key === docKey;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectDoc(key)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#4338CA] text-white dark:bg-[#6366F1]'
                    : 'text-[#475569] hover:bg-[#E6E4DD] dark:text-[#94A3B8] dark:hover:bg-[#171F30]'
                }`}
              >
                {LEGAL_DOCS[key].title.replace(' (Draft)', '')}
              </button>
            );
          })}
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-[#92400E] dark:text-amber-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#FBBF24]" />
            <p>
              <strong>Transparency notice:</strong> This document is a product draft pending formal
              legal counsel review. PACE currently runs as a client-side local preview with zero
              external data transmission.
            </p>
          </div>

          {doc.sections.map((section) => (
            <section key={section.heading} className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {section.heading}
              </h3>
              <p className="text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <div className="flex justify-end border-t border-[#E6E4DD] px-6 py-3.5 dark:border-[#1E293B]">
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap shrink-0 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] px-4 py-2 text-sm font-semibold text-white transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
