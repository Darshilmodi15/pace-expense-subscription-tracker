import React, { useState } from 'react';
import {
  Building,
  CheckCircle2,
  FileText,
  Plus,
  X,
} from 'lucide-react';
import type { ContactType, InvoiceDirection } from '../domain/types';
import { getRolePermissions, ROLE_LABELS } from '../domain/business';
import { formatINR, parseRupeesInput } from '../domain/money';
import { formatDisplayDate, isValidDateString } from '../domain/dates';
import { useApp } from '../contexts/AppContext';

export const BusinessInvoicesScreen: React.FC = () => {
  const {
    state,
    today,
    businessSummary,
    saveInvoice,
    settleInvoiceNow,
    saveContact,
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

  // Invoice Form state
  const [invoiceNumber, setInvoiceNumber] = useState(`INV-${new Date().getFullYear()}-048`);
  const [direction, setDirection] = useState<InvoiceDirection>('receivable');
  const [contactName, setContactName] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [invNote, setInvNote] = useState('');
  const [invError, setInvError] = useState('');

  // Contact Form state
  const [cName, setCName] = useState('');
  const [cType, setCType] = useState<ContactType>('customer');
  const [cEmail, setCEmail] = useState('');
  const [cGstin, setCGstin] = useState('');
  const [cError, setCError] = useState('');

  const filteredInvoices = biz.invoices.filter((inv) =>
    dirFilter === 'all' ? true : inv.direction === dirFilter
  );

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
    saveInvoice({
      invoiceNumber: invoiceNumber.trim(),
      direction,
      contactId: matchedContact?.id ?? `contact-ad-hoc-${Date.now()}`,
      contactName: contactName.trim(),
      issueDate: today,
      dueDate,
      amountPaise: paise,
      status: dueDate < today ? 'overdue' : 'sent',
      note: invNote.trim(),
    });
    setContactName('');
    setAmountRaw('');
    setInvNote('');
    setInvError('');
    setShowInvoiceForm(false);
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim() || !cEmail.trim()) {
      setCError('Contact name and email are required.');
      return;
    }
    saveContact({
      name: cName.trim(),
      type: cType,
      email: cEmail.trim(),
      gstin: cGstin.trim() || undefined,
      paymentTermsDays: 30,
      notes: '',
    });
    setCName('');
    setCEmail('');
    setCGstin('');
    setCError('');
    setShowContactForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Invoices, Customers &amp; Vendors
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
            Track open receivables and vendor payables. Settling an invoice posts a linked business transaction and audit entry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[#EEF1F5] dark:bg-[#1C2028]">
            <button
              type="button"
              onClick={() => setTab('invoices')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'invoices'
                  ? 'bg-white dark:bg-[#2A303C] text-[#10141B] dark:text-[#F3F5F8] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9AA3B2]'
              }`}
            >
              Invoices ({biz.invoices.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('contacts')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'contacts'
                  ? 'bg-white dark:bg-[#2A303C] text-[#10141B] dark:text-[#F3F5F8] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9AA3B2]'
              }`}
            >
              Directory ({biz.contacts.length})
            </button>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={() =>
                tab === 'invoices'
                  ? setShowInvoiceForm((v) => !v)
                  : setShowContactForm((v) => !v)
              }
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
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
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Open Receivables (AR)</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0A875D] dark:text-[#2EE6A6]">
            {formatINR(businessSummary.totalReceivablesOpenPaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Open Payables (AP)</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {formatINR(businessSummary.totalPayablesOpenPaise, { lang })}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">Overdue Invoices</div>
          <div
            className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
              businessSummary.overdueInvoiceCount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-[#0A875D] dark:text-[#2EE6A6]'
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
              className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#0A875D]/40 dark:border-[#2EE6A6]/40 p-5 sm:p-6 space-y-4"
              noValidate
            >
              <h2 className="text-base font-semibold">Create Invoice Record</h2>
              {invError && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {invError}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="inv-num" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                    Invoice #
                  </label>
                  <input
                    id="inv-num"
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="inv-dir" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                    Type
                  </label>
                  <select
                    id="inv-dir"
                    value={direction}
                    onChange={(e) => setDirection(e.target.value as InvoiceDirection)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                  >
                    <option value="receivable">Customer Receivable (AR)</option>
                    <option value="payable">Vendor Payable (AP)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="inv-contact" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                    Customer / Vendor
                  </label>
                  <input
                    id="inv-contact"
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Kestrel Logistics Ltd."
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="inv-amount" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                    Amount (INR)
                  </label>
                  <input
                    id="inv-amount"
                    type="text"
                    inputMode="decimal"
                    value={amountRaw}
                    onChange={(e) => setAmountRaw(e.target.value)}
                    placeholder="75000"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="inv-due" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                    Due Date
                  </label>
                  <input
                    id="inv-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="inv-note" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                    Description / Line Item Summary
                  </label>
                  <input
                    id="inv-note"
                    type="text"
                    value={invNote}
                    onChange={(e) => setInvNote(e.target.value)}
                    placeholder="Monthly product retainer — June milestone"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowInvoiceForm(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-sm font-semibold cursor-pointer"
                >
                  Save Invoice
                </button>
              </div>
            </form>
          )}

          <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4E7EC] dark:border-[#252A34] flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold inline-flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#0A875D] dark:text-[#2EE6A6]" aria-hidden="true" />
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
                        ? 'bg-[#E7F7F0] dark:bg-[#1B2A25] text-[#086A49] dark:text-[#2EE6A6]'
                        : 'text-[#6B7280] dark:text-[#9AA3B2] hover:bg-[#EEF1F5] dark:hover:bg-[#1C2028]'
                    }`}
                  >
                    {d === 'all' ? 'All' : d === 'receivable' ? 'Receivables' : 'Payables'}
                  </button>
                ))}
              </div>
            </div>

            {filteredInvoices.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#6B7280] dark:text-[#848E9F]">
                No invoices match this filter.
              </p>
            ) : (
              <ul className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]">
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
                          <span className="font-mono text-xs font-semibold text-[#6B7280] dark:text-[#848E9F]">
                            {inv.invoiceNumber}
                          </span>
                          <span className="text-sm font-semibold">{inv.contactName}</span>
                          <span
                            className={`text-xs font-semibold ${
                              inv.status === 'paid'
                                ? 'text-[#0A875D] dark:text-[#2EE6A6]'
                                : isOverdue
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            · {inv.status === 'paid' ? 'Paid' : isOverdue ? 'Overdue' : 'Open'}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-[#6B7280] dark:text-[#848E9F] flex flex-wrap items-center gap-2">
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

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`font-mono text-base font-bold tabular-nums ${
                            inv.direction === 'receivable'
                              ? 'text-[#0A875D] dark:text-[#2EE6A6]'
                              : ''
                          }`}
                        >
                          {inv.direction === 'receivable' ? '+' : '-'}
                          {formatINR(inv.amountPaise, { lang })}
                        </span>

                        {inv.status !== 'paid' && canManage && (
                          <button
                            type="button"
                            onClick={() => settleInvoiceNow(inv.id)}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Mark Paid</span>
                          </button>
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
              className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#0A875D]/40 dark:border-[#2EE6A6]/40 p-5 sm:p-6 space-y-4"
              noValidate
            >
              <h2 className="text-base font-semibold">Add Customer or Vendor</h2>
              {cError && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {cError}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                    Organization Name
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="Horizon Cloud India"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="c-type" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                    Relationship
                  </label>
                  <select
                    id="c-type"
                    value={cType}
                    onChange={(e) => setCType(e.target.value as ContactType)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                  >
                    <option value="customer">Customer</option>
                    <option value="vendor">Vendor</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                    Billing Email
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    value={cEmail}
                    onChange={(e) => setCEmail(e.target.value)}
                    placeholder="accounts@company.in"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="c-gstin" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                    GSTIN (Optional)
                  </label>
                  <input
                    id="c-gstin"
                    type="text"
                    value={cGstin}
                    onChange={(e) => setCGstin(e.target.value)}
                    placeholder="27AABCM1234F1Z5"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-sm"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowContactForm(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-sm font-semibold cursor-pointer"
                >
                  Save Contact
                </button>
              </div>
            </form>
          )}

          <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] overflow-hidden">
            <ul className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]">
              {biz.contacts.map((c) => (
                <li key={c.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <Building className="w-4 h-4 mt-1 text-[#6B7280] dark:text-[#848E9F] shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-sm font-semibold">
                        {c.name}{' '}
                        <span className="text-xs font-medium capitalize text-[#0A875D] dark:text-[#2EE6A6]">
                          · {c.type}
                        </span>
                      </div>
                      <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">{c.email}</div>
                    </div>
                  </div>
                  {c.gstin && (
                    <div className="font-mono text-xs text-[#6B7280] dark:text-[#848E9F]">
                      GSTIN: {c.gstin}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {!canManage && (
        <p className="text-xs text-[#6B7280] dark:text-[#848E9F]">
          Signed in as {activeActor ? ROLE_LABELS[activeActor.role] : 'Viewer'} (read-only for invoices). Switch active user on Business Overview or Approvals to create or settle invoices.
        </p>
      )}
    </div>
  );
};
