import React, { useMemo, useState } from 'react';
import {
  Building,
  CheckCircle2,
  FileText,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { ContactRecord, ContactType, Invoice, InvoiceDirection } from '../domain/types';
import { getRolePermissions, ROLE_LABELS } from '../domain/business';
import { formatINR, formatPaiseForInput, parseRupeesInput } from '../domain/money';
import { formatDisplayDate, isValidDateString } from '../domain/dates';
import { useApp } from '../contexts/AppContext';
import { ConfirmDialog } from './ConfirmDialog';

function computeNextInvoiceNumber(invoices: Invoice[], today: string): string {
  const year = today.slice(0, 4) || String(new Date().getFullYear());
  let maxSeq = 0;
  for (const inv of invoices) {
    const match = inv.invoiceNumber.match(/(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
    }
  }
  const nextSeq = String(maxSeq + 1).padStart(3, '0');
  return `INV-${year}-${nextSeq}`;
}

export const BusinessInvoicesScreen: React.FC = () => {
  const {
    state,
    today,
    businessSummary,
    saveInvoice,
    deleteInvoice,
    settleInvoiceNow,
    saveContact,
    deleteContact,
  } = useApp();

  const lang = state.preferences.language;
  const biz = state.business;
  const activeActor =
    biz.teamMembers.find((m) => m.id === biz.activeActorMemberId) ?? biz.teamMembers[0];
  const canManage = activeActor ? getRolePermissions(activeActor.role).canManageInvoices : false;

  const [tab, setTab] = useState<'invoices' | 'contacts'>('invoices');
  const [dirFilter, setDirFilter] = useState<'all' | InvoiceDirection>('all');
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [showContactForm, setShowContactForm] = useState(false);

  const nextAutoNumber = useMemo(
    () => computeNextInvoiceNumber(biz.invoices, today),
    [biz.invoices, today]
  );

  // Invoice Form state (create or edit)
  const [editingInv, setEditingInv] = useState<Invoice | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState(nextAutoNumber);
  const [direction, setDirection] = useState<InvoiceDirection>('receivable');
  const [contactName, setContactName] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [invNote, setInvNote] = useState('');
  const [invError, setInvError] = useState('');
  const [deleteInvTarget, setDeleteInvTarget] = useState<Invoice | null>(null);

  // Contact Form state (create or edit)
  const [editingContact, setEditingContact] = useState<ContactRecord | null>(null);
  const [cName, setCName] = useState('');
  const [cType, setCType] = useState<ContactType>('customer');
  const [cEmail, setCEmail] = useState('');
  const [cGstin, setCGstin] = useState('');
  const [cError, setCError] = useState('');
  const [deleteContactTarget, setDeleteContactTarget] = useState<ContactRecord | null>(null);

  const filteredInvoices = biz.invoices.filter((inv) =>
    dirFilter === 'all' ? true : inv.direction === dirFilter
  );

  const openNewInvoice = () => {
    setEditingInv(null);
    setInvoiceNumber(computeNextInvoiceNumber(biz.invoices, today));
    setDirection('receivable');
    setContactName('');
    setAmountRaw('');
    setDueDate(today);
    setInvNote('');
    setInvError('');
    setShowInvoiceForm(true);
  };

  const openEditInvoice = (inv: Invoice) => {
    setEditingInv(inv);
    setInvoiceNumber(inv.invoiceNumber);
    setDirection(inv.direction);
    setContactName(inv.contactName);
    setAmountRaw(formatPaiseForInput(inv.amountPaise));
    setDueDate(inv.dueDate);
    setInvNote(inv.note);
    setInvError('');
    setShowInvoiceForm(true);
  };

  const openNewContact = () => {
    setEditingContact(null);
    setCName('');
    setCType('customer');
    setCEmail('');
    setCGstin('');
    setCError('');
    setShowContactForm(true);
  };

  const openEditContact = (c: ContactRecord) => {
    setEditingContact(c);
    setCName(c.name);
    setCType(c.type);
    setCEmail(c.email);
    setCGstin(c.gstin ?? '');
    setCError('');
    setShowContactForm(true);
  };

  const handleSaveInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceNumber.trim() || !contactName.trim()) {
      setInvError('Invoice number and customer/vendor name are required.');
      return;
    }
    const paise = parseRupeesInput(amountRaw, false);
    if (paise === null || paise <= 0) {
      setInvError('Enter a valid positive amount.');
      return;
    }
    if (!isValidDateString(dueDate)) {
      setInvError('Enter a valid due date.');
      return;
    }
    const matchedContact = biz.contacts.find(
      (c) => c.name.toLowerCase() === contactName.trim().toLowerCase()
    );
    saveInvoice(
      {
        invoiceNumber: invoiceNumber.trim(),
        direction,
        contactId: matchedContact?.id ?? editingInv?.contactId ?? `contact-ad-hoc-${Date.now()}`,
        contactName: contactName.trim(),
        issueDate: editingInv?.issueDate ?? today,
        dueDate,
        amountPaise: paise,
        status:
          editingInv?.status === 'paid'
            ? 'paid'
            : dueDate < today
              ? 'overdue'
              : 'sent',
        paidDate: editingInv?.paidDate,
        linkedTransactionId: editingInv?.linkedTransactionId,
        note: invNote.trim(),
      },
      editingInv?.id
    );
    setEditingInv(null);
    setShowInvoiceForm(false);
    setInvError('');
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim() || !cEmail.trim()) {
      setCError('Contact name and email are required.');
      return;
    }
    saveContact(
      {
        name: cName.trim(),
        type: cType,
        email: cEmail.trim(),
        gstin: cGstin.trim() || undefined,
        paymentTermsDays: editingContact?.paymentTermsDays ?? 30,
        notes: editingContact?.notes ?? '',
      },
      editingContact?.id
    );
    setEditingContact(null);
    setShowContactForm(false);
    setCError('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Invoices, Customers &amp; Vendors
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            Track open receivables and vendor payables. Settling an invoice posts a linked business transaction and audit entry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[#F2F1EC] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46]">
            <button
              type="button"
              onClick={() => setTab('invoices')}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'invoices'
                  ? 'bg-white dark:bg-[#232F46] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              Invoices ({biz.invoices.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('contacts')}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'contacts'
                  ? 'bg-white dark:bg-[#232F46] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              Directory ({biz.contacts.length})
            </button>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={() => {
                if (tab === 'invoices') {
                  if (showInvoiceForm) {
                    setShowInvoiceForm(false);
                    setEditingInv(null);
                  } else {
                    openNewInvoice();
                  }
                } else {
                  if (showContactForm) {
                    setShowContactForm(false);
                    setEditingContact(null);
                  } else {
                    openNewContact();
                  }
                }
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-xs"
            >
              {(tab === 'invoices' ? showInvoiceForm : showContactForm) ? (
                <>
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Close</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{tab === 'invoices' ? 'New Invoice' : 'Add Contact'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* AR / AP Summary Strip */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Open Receivables (AR)</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#047857] dark:text-[#34D399] monetary-value">
            {formatINR(businessSummary.totalReceivablesOpenPaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Open Payables (AP)</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] monetary-value">
            {formatINR(businessSummary.totalPayablesOpenPaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Overdue Invoices</div>
          <div
            className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
              businessSummary.overdueInvoiceCount > 0
                ? 'text-[#BE123C] dark:text-[#FB7185]'
                : 'text-[#047857] dark:text-[#34D399]'
            }`}
          >
            {businessSummary.overdueInvoiceCount}
          </div>
        </div>
      </section>

      {tab === 'invoices' ? (
        <>
          {showInvoiceForm && (
            <form
              onSubmit={handleSaveInvoice}
              className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#4338CA]/40 dark:border-[#6366F1]/40 p-5 sm:p-6 space-y-4"
              noValidate
            >
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {editingInv ? `Edit ${editingInv.invoiceNumber}` : 'Create Invoice Record'}
              </h2>
              {invError && (
                <p role="alert" className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
                  {invError}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="inv-num" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                    Invoice #
                  </label>
                  <input
                    id="inv-num"
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label htmlFor="inv-dir" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                    Type
                  </label>
                  <select
                    id="inv-dir"
                    value={direction}
                    onChange={(e) => setDirection(e.target.value as InvoiceDirection)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    <option value="receivable">Customer Receivable (AR)</option>
                    <option value="payable">Vendor Payable (AP)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="inv-contact" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                    Customer / Vendor
                  </label>
                  <input
                    id="inv-contact"
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Kestrel Logistics Ltd."
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label htmlFor="inv-amount" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                    Amount (INR)
                  </label>
                  <input
                    id="inv-amount"
                    type="text"
                    inputMode="decimal"
                    value={amountRaw}
                    onChange={(e) => setAmountRaw(e.target.value)}
                    placeholder="75000"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="inv-due" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                    Due Date
                  </label>
                  <input
                    id="inv-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="inv-note" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                    Description / Line Item Summary
                  </label>
                  <input
                    id="inv-note"
                    type="text"
                    value={invNote}
                    onChange={(e) => setInvNote(e.target.value)}
                    placeholder="Monthly product retainer — June milestone"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowInvoiceForm(false);
                    setEditingInv(null);
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold cursor-pointer"
                >
                  {editingInv ? 'Update Invoice' : 'Save Invoice'}
                </button>
              </div>
            </form>
          )}

          <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E6E4DD] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold inline-flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC]">
                <FileText className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
                <span>Invoice Ledger</span>
              </h2>
              <div className="flex items-center gap-1.5 text-xs">
                {(['all', 'receivable', 'payable'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDirFilter(d)}
                    className={`min-h-[32px] px-3 rounded-lg font-semibold capitalize cursor-pointer ${
                      dirFilter === d
                        ? 'bg-[#EEF2FF] dark:bg-[#6366F1]/20 text-[#4338CA] dark:text-[#A5B4FC]'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30]'
                    }`}
                  >
                    {d === 'all' ? 'All' : d === 'receivable' ? 'Receivables' : 'Payables'}
                  </button>
                ))}
              </div>
            </div>

            {filteredInvoices.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
                No invoices match this filter.
              </p>
            ) : (
              <ul className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]">
                {filteredInvoices.map((inv) => {
                  const isOverdue =
                    inv.status === 'overdue' || (inv.status === 'sent' && inv.dueDate < today);
                  return (
                    <li
                      key={inv.id}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                            {inv.invoiceNumber}
                          </span>
                          <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            {inv.contactName}
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              inv.status === 'paid'
                                ? 'text-[#047857] dark:text-[#34D399]'
                                : isOverdue
                                  ? 'text-[#BE123C] dark:text-[#FB7185]'
                                  : 'text-[#B45309] dark:text-[#FBBF24]'
                            }`}
                          >
                            · {inv.status === 'paid' ? 'Paid' : isOverdue ? 'Overdue' : 'Open'}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] flex flex-wrap items-center gap-2">
                          <span>{inv.direction === 'receivable' ? 'Receivable (AR)' : 'Payable (AP)'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Due {formatDisplayDate(inv.dueDate, lang, 'medium')}
                          </span>
                          {inv.note && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{inv.note}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <span
                          className={`font-mono text-base font-bold tabular-nums monetary-value mr-1 ${
                            inv.direction === 'receivable'
                              ? 'text-[#047857] dark:text-[#34D399]'
                              : 'text-[#0F172A] dark:text-[#F8FAFC]'
                          }`}
                        >
                          {inv.direction === 'receivable' ? '+' : '-'}
                          {formatINR(inv.amountPaise, { lang })}
                        </span>

                        {inv.status !== 'paid' && canManage && (
                          <button
                            type="button"
                            onClick={() => settleInvoiceNow(inv.id)}
                            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Mark Paid</span>
                          </button>
                        )}

                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditInvoice(inv)}
                              aria-label={`Edit invoice ${inv.invoiceNumber}`}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-[#64748B] hover:text-[#4338CA] dark:hover:text-[#A5B4FC] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteInvTarget(inv)}
                              aria-label={`Delete invoice ${inv.invoiceNumber}`}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-[#64748B] hover:text-[#BE123C] dark:hover:text-[#FB7185] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      ) : (
        <>
          {showContactForm && (
            <form
              onSubmit={handleSaveContact}
              className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#4338CA]/40 dark:border-[#6366F1]/40 p-5 sm:p-6 space-y-4"
              noValidate
            >
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {editingContact ? `Edit ${editingContact.name}` : 'Add Customer or Vendor'}
              </h2>
              {cError && (
                <p role="alert" className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
                  {cError}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                    Organization Name
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="Horizon Cloud India"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label htmlFor="c-type" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                    Relationship
                  </label>
                  <select
                    id="c-type"
                    value={cType}
                    onChange={(e) => setCType(e.target.value as ContactType)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    <option value="customer">Customer</option>
                    <option value="vendor">Vendor</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                    Billing Email
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    value={cEmail}
                    onChange={(e) => setCEmail(e.target.value)}
                    placeholder="accounts@company.in"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label htmlFor="c-gstin" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                    GSTIN (Optional)
                  </label>
                  <input
                    id="c-gstin"
                    type="text"
                    value={cGstin}
                    onChange={(e) => setCGstin(e.target.value)}
                    placeholder="27AABCM1234F1Z5"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowContactForm(false);
                    setEditingContact(null);
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold cursor-pointer"
                >
                  {editingContact ? 'Update Contact' : 'Save Contact'}
                </button>
              </div>
            </form>
          )}

          <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] overflow-hidden">
            <ul className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]">
              {biz.contacts.map((c) => (
                <li key={c.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <Building className="w-4 h-4 mt-1 text-[#64748B] dark:text-[#94A3B8] shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {c.name}{' '}
                        <span className="text-xs font-medium capitalize text-[#4338CA] dark:text-[#A5B4FC]">
                          · {c.type}
                        </span>
                      </div>
                      <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{c.email}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {c.gstin && (
                      <div className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8] mr-1">
                        GSTIN: {c.gstin}
                      </div>
                    )}
                    {canManage && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditContact(c)}
                          aria-label={`Edit contact ${c.name}`}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg border border-[#E6E4DD] dark:border-[#232F46] text-[#64748B] hover:text-[#4338CA] dark:hover:text-[#A5B4FC] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteContactTarget(c)}
                          aria-label={`Delete contact ${c.name}`}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg border border-[#E6E4DD] dark:border-[#232F46] text-[#64748B] hover:text-[#BE123C] dark:hover:text-[#FB7185] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {!canManage && (
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          Signed in as {activeActor ? ROLE_LABELS[activeActor.role] : 'Viewer'} (read-only for invoices). Switch active user on Business Overview or Approvals to create or settle invoices.
        </p>
      )}

      <ConfirmDialog
        open={deleteInvTarget !== null}
        title="Delete invoice?"
        body={
          deleteInvTarget
            ? `Remove invoice ${deleteInvTarget.invoiceNumber} for ${deleteInvTarget.contactName}?`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteInvTarget(null)}
        onConfirm={() => {
          if (deleteInvTarget) deleteInvoice(deleteInvTarget.id);
          setDeleteInvTarget(null);
        }}
      />

      <ConfirmDialog
        open={deleteContactTarget !== null}
        title="Delete contact?"
        body={
          deleteContactTarget
            ? `Remove "${deleteContactTarget.name}" from your business directory?`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteContactTarget(null)}
        onConfirm={() => {
          if (deleteContactTarget) deleteContact(deleteContactTarget.id);
          setDeleteContactTarget(null);
        }}
      />
    </div>
  );
};
