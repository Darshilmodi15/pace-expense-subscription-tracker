import React, { useEffect, useState } from 'react';
import { Upload, X, CheckCircle2, AlertTriangle, Eye, Check } from 'lucide-react';
import { importTransactionsFromCsv, type CsvImportResult } from '../domain/csv';
import { formatINR } from '../domain/money';
import { useApp } from '../contexts/AppContext';
import { translateCategory } from '../i18n/translations';

export const CsvImportModal: React.FC = () => {
  const {
    csvModalOpen,
    closeCsvModal,
    scopedTransactions,
    state,
    importTransactions,
    pushToast,
    t,
  } = useApp();
  const lang = state.preferences.language;

  const [csvText, setCsvText] = useState('');
  const [preview, setPreview] = useState<CsvImportResult | null>(null);
  const [importedDone, setImportedDone] = useState(false);

  useEffect(() => {
    if (!csvModalOpen) {
      setCsvText('');
      setPreview(null);
      setImportedDone(false);
    }
  }, [csvModalOpen]);

  useEffect(() => {
    if (!csvModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCsvModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [csvModalOpen, closeCsvModal]);

  if (!csvModalOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setCsvText(content);
      setPreview(null);
      setImportedDone(false);
    };
    reader.readAsText(file);
  };

  // Step 1: Parse & validate WITHOUT mutating state
  const handleValidatePreview = () => {
    const parsed = importTransactionsFromCsv(csvText, scopedTransactions);
    setPreview(parsed);
    setImportedDone(false);
  };

  // Step 2: Confirm & commit validated rows
  const handleConfirmImport = () => {
    if (!preview || preview.headerError || preview.imported.length === 0) return;
    importTransactions(preview.imported);
    setImportedDone(true);
    pushToast({
      message: `Imported ${preview.imported.length} transactions cleanly.`,
      tone: 'success',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#090C14]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
      onClick={closeCsvModal}
    >
      <div
        className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E6E4DD] dark:border-[#1E293B]">
          <div>
            <h2
              id="csv-modal-title"
              className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              {t('csvImportTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              {t('csvImportSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCsvModal}
            aria-label={t('close')}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="text-xs font-mono px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-[#475569] dark:text-[#94A3B8]">
            {t('csvColumnsRequired')} (columns accepted in any order)
          </div>

          <div>
            <label className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer">
              <Upload className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
              <span>{t('csvChooseFile')}</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <div>
            <label
              htmlFor="csv-paste-area"
              className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5"
            >
              {t('csvPasteLabel')}
            </label>
            <textarea
              id="csv-paste-area"
              rows={5}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setPreview(null);
                setImportedDone(false);
              }}
              placeholder={t('csvPastePlaceholder')}
              className="w-full p-3 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] font-mono text-xs leading-relaxed text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>

          {/* Step 1 Validation Preview */}
          {preview && (
            <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] space-y-3">
              {preview.headerError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 text-xs text-[#BE123C] dark:text-[#FB7185]"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{preview.headerError}</span>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-lg bg-white dark:bg-[#111623] p-2.5 border border-[#E6E4DD] dark:border-[#1E293B]">
                      <div className="font-mono text-xl font-bold text-[#047857] dark:text-[#34D399]">
                        {preview.imported.length}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {importedDone ? t('csvImportedCount') : 'Ready to import'}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-[#111623] p-2.5 border border-[#E6E4DD] dark:border-[#1E293B]">
                      <div className="font-mono text-xl font-bold text-[#B45309] dark:text-[#FBBF24]">
                        {preview.skippedDuplicates}
                      </div>
                      <div className="text-[11px] text-[#64748B]">{t('csvSkippedCount')}</div>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-[#111623] p-2.5 border border-[#E6E4DD] dark:border-[#1E293B]">
                      <div className="font-mono text-xl font-bold text-[#BE123C] dark:text-[#FB7185]">
                        {preview.rejected.length}
                      </div>
                      <div className="text-[11px] text-[#64748B]">{t('csvRejectedCount')}</div>
                    </div>
                  </div>

                  {/* Preview table of first 5 valid rows */}
                  {preview.imported.length > 0 && !importedDone && (
                    <div className="pt-2 border-t border-[#E6E4DD] dark:border-[#232F46]">
                      <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
                        Preview ({Math.min(5, preview.imported.length)} of {preview.imported.length} valid rows)
                      </div>
                      <div className="space-y-1 max-h-36 overflow-y-auto text-xs">
                        {preview.imported.slice(0, 5).map((row) => (
                          <div
                            key={row.id}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B]"
                          >
                            <div className="min-w-0 truncate">
                              <span className="font-mono text-[11px] text-[#64748B] mr-2">
                                {row.date}
                              </span>
                              <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                                {row.note || translateCategory(lang, row.category)}
                              </span>
                              <span className="ml-1.5 text-[11px] text-[#64748B]">
                                ({translateCategory(lang, row.category)})
                              </span>
                            </div>
                            <span className="font-mono font-semibold shrink-0 tabular-nums">
                              {row.type === 'income' ? '+' : '-'}
                              {formatINR(row.amountPaise, { lang })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {preview.rejected.length > 0 && (
                    <div className="pt-2 border-t border-[#E6E4DD] dark:border-[#232F46]">
                      <div className="text-xs font-semibold mb-1.5 text-[#0F172A] dark:text-[#F8FAFC]">
                        {t('csvRejectionReasons')}
                      </div>
                      <ul className="space-y-1 max-h-36 overflow-y-auto text-xs text-[#BE123C] dark:text-[#FB7185]">
                        {preview.rejected.map((item, idx) => (
                          <li key={`${item.rowNumber}-${idx}`} className="font-mono">
                            {t('csvRowLabel', { row: item.rowNumber })}: {item.reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {importedDone && (
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Imported {preview.imported.length} rows into active workspace.
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={closeCsvModal}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
            >
              {t('close')}
            </button>

            {!preview || preview.headerError || preview.imported.length === 0 || importedDone ? (
              <button
                type="button"
                onClick={handleValidatePreview}
                disabled={!csvText.trim()}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                <span>{t('csvValidatePreview')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmImport}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#047857] hover:bg-[#065F46] dark:bg-[#34D399] dark:hover:bg-[#10B981] text-white dark:text-[#090C14] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>{t('csvConfirmImport', { count: preview.imported.length })}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
