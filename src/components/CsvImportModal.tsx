import React, { useEffect, useState } from 'react';
import { Upload, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import { importTransactionsFromCsv, type CsvImportResult } from '../domain/csv';
import { useApp } from '../contexts/AppContext';

export const CsvImportModal: React.FC = () => {
  const { csvModalOpen, closeCsvModal, state, importTransactions, t } = useApp();

  const [csvText, setCsvText] = useState('');
  const [result, setResult] = useState<CsvImportResult | null>(null);

  useEffect(() => {
    if (!csvModalOpen) {
      setCsvText('');
      setResult(null);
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
      setResult(null);
    };
    reader.readAsText(file);
  };

  const handleRunImport = () => {
    const parsed = importTransactionsFromCsv(csvText, state.transactions);
    setResult(parsed);
    if (!parsed.headerError && parsed.imported.length > 0) {
      importTransactions(parsed.imported);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
      onClick={closeCsvModal}
    >
      <div
        className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4E7EC] dark:border-[#252A34]">
          <div>
            <h2 id="csv-modal-title" className="font-display text-lg font-bold">
              {t('csvImportTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#848E9F]">
              {t('csvImportSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCsvModal}
            aria-label={t('close')}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9AA3B2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="text-xs font-mono px-3 py-2 rounded-lg bg-[#F6F7F9] dark:bg-[#1C2028] text-[#4B5563] dark:text-[#9AA3B2]">
            {t('csvColumnsRequired')}
          </div>

          <div>
            <label className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] hover:bg-[#EEF1F5] dark:hover:bg-[#1D222C] text-sm font-medium cursor-pointer">
              <Upload className="w-4 h-4" aria-hidden="true" />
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
              className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5"
            >
              {t('csvPasteLabel')}
            </label>
            <textarea
              id="csv-paste-area"
              rows={6}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setResult(null);
              }}
              placeholder={t('csvPastePlaceholder')}
              className="w-full p-3 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] font-mono text-xs leading-relaxed"
            />
          </div>

          {/* Import Result Summary */}
          {result && (
            <div className="p-4 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] space-y-3">
              {result.headerError ? (
                <div role="alert" className="flex items-start gap-2 text-xs text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{result.headerError}</span>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div>
                      <div className="font-mono text-xl font-bold text-[#0A875D] dark:text-[#2EE6A6]">
                        {result.imported.length}
                      </div>
                      <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                        {t('csvImportedCount')}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-xl font-bold text-amber-600 dark:text-amber-400">
                        {result.skippedDuplicates}
                      </div>
                      <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                        {t('csvSkippedCount')}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-xl font-bold text-rose-600 dark:text-rose-400">
                        {result.rejected.length}
                      </div>
                      <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                        {t('csvRejectedCount')}
                      </div>
                    </div>
                  </div>

                  {result.rejected.length > 0 && (
                    <div className="pt-3 border-t border-[#E4E7EC] dark:border-[#2C323E]">
                      <div className="text-xs font-semibold mb-1.5">
                        {t('csvRejectionReasons')}
                      </div>
                      <ul className="space-y-1 max-h-40 overflow-y-auto text-xs text-rose-600 dark:text-rose-400">
                        {result.rejected.map((item, idx) => (
                          <li key={`${item.rowNumber}-${idx}`} className="font-mono">
                            {t('csvRowLabel', { row: item.rowNumber })}: {item.reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.imported.length > 0 && result.rejected.length === 0 && (
                    <div className="flex items-center gap-2 text-xs text-[#0A875D] dark:text-[#2EE6A6]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        {result.imported.length} {t('csvImportedCount').toLowerCase()}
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
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] text-sm font-medium cursor-pointer"
            >
              {t('close')}
            </button>
            <button
              type="button"
              onClick={handleRunImport}
              disabled={!csvText.trim()}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {t('csvPreviewAndImport')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
