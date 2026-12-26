import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast, t } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning' || toast.tone === 'error'
              ? AlertTriangle
              : Info;

        const iconColor =
          toast.tone === 'success'
            ? 'text-[#0A875D] dark:text-[#2EE6A6]'
            : toast.tone === 'warning'
              ? 'text-amber-600 dark:text-amber-400'
              : toast.tone === 'error'
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-500 dark:text-slate-400';

        return (
          <div
            key={toast.id}
            role="status"
            className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#1A1E26] border border-[#E4E7EC] dark:border-[#2C323E] shadow-lg text-sm text-[#10141B] dark:text-[#F3F5F8]"
          >
            <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} aria-hidden="true" />
            <span className="flex-1 leading-snug">{toast.message}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  dismissToast(toast.id);
                }}
                className="px-2.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg text-[#062017] bg-[#2EE6A6] hover:bg-[#24D396] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label={t('close')}
              className="p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#10141B] dark:text-[#9AA3B2] dark:hover:text-[#F3F5F8] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
