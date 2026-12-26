import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  body,
  confirmLabel,
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  const { t } = useApp();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {destructive && (
              <AlertTriangle
                className="w-5 h-5 shrink-0 text-rose-600 dark:text-rose-400"
                aria-hidden="true"
              />
            )}
            <h2
              id="confirm-dialog-title"
              className="text-lg font-semibold text-[#10141B] dark:text-[#F3F5F8]"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t('close')}
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#10141B] dark:text-[#9AA3B2] dark:hover:text-[#F3F5F8] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9AA3B2]">
          {body}
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 min-h-[44px] text-sm font-medium rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] text-[#10141B] dark:text-[#F3F5F8] hover:bg-[#EEF1F5] dark:hover:bg-[#1E232D] transition-colors whitespace-nowrap cursor-pointer"
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
              destructive
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017]'
            }`}
          >
            {confirmLabel ?? t('confirm')}
          </button>
        </div>
      </div>
    </div>
  );
};
