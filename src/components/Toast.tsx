import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast, t } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-20 right-4 lg:right-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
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
            ? 'text-[#047857] dark:text-[#34D399]'
            : toast.tone === 'warning'
              ? 'text-[#B45309] dark:text-[#FBBF24]'
              : toast.tone === 'error'
                ? 'text-[#BE123C] dark:text-[#FB7185]'
                : 'text-[#4338CA] dark:text-[#818CF8]';

        return (
          <div
            key={toast.id}
            role="status"
            className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] shadow-lg text-sm text-[#0F172A] dark:text-[#F8FAFC]"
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
                className="px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg text-white bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label={t('close')}
              className="p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
