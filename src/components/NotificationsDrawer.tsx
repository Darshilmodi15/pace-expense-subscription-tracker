import React from 'react';
import { AlertCircle, AlertTriangle, Bell, CheckCheck, Info, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const NotificationsDrawer: React.FC = () => {
  const {
    notifications,
    notificationsOpen,
    setNotificationsOpen,
    dismissNotification,
    clearAllNotifications,
    setActiveScreen,
  } = useApp();

  if (!notificationsOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      onClick={() => setNotificationsOpen(false)}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#E4E7EC] bg-white shadow-2xl dark:border-[#222731] dark:bg-[#12151B]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E4E7EC] px-5 py-4 dark:border-[#222731]">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-[#0A875D] dark:text-[#2EE6A6]" />
            <h2 className="font-display text-base font-bold text-[#10141B] dark:text-[#F3F5F8]">
              Actionable Alerts
            </h2>
            {notifications.length > 0 && (
              <span className="font-mono text-xs font-semibold text-[#5C6675] dark:text-[#8E99AA]">
                ({notifications.length})
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={clearAllNotifications}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0A875D] hover:bg-[#E7F7F0] dark:text-[#2EE6A6] dark:hover:bg-[#172822]"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Clear all</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setNotificationsOpen(false)}
              aria-label="Close notifications"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#EEF1F5] dark:text-[#8E99AA] dark:hover:bg-[#1C222D]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {notifications.length === 0 ? (
            <div className="rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-8 text-center dark:border-[#222731] dark:bg-[#171B23]">
              <p className="text-sm font-semibold text-[#10141B] dark:text-[#F3F5F8]">
                You&apos;re all caught up
              </p>
              <p className="mt-1 text-xs text-[#5C6675] dark:text-[#8E99AA]">
                Budget limits, upcoming bills, renewals, and workflow approvals are clear.
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              const Icon =
                item.severity === 'danger'
                  ? AlertCircle
                  : item.severity === 'warning'
                    ? AlertTriangle
                    : Info;
              const iconTone =
                item.severity === 'danger'
                  ? 'text-rose-600 dark:text-rose-400'
                  : item.severity === 'warning'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-[#0A875D] dark:text-[#2EE6A6]';

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] p-3.5 transition hover:border-[#0A875D]/40 dark:border-[#222832] dark:bg-[#161A22]"
                >
                  <div className="flex items-start gap-3">
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconTone}`} />
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveScreen(item.targetScreen);
                          setNotificationsOpen(false);
                        }}
                        className="text-left text-sm font-semibold text-[#10141B] hover:underline dark:text-[#F3F5F8]"
                      >
                        {item.title}
                      </button>
                      <p className="mt-1 text-xs text-[#5C6675] dark:text-[#9AA5B5]">
                        {item.detail}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => dismissNotification(item.id)}
                      aria-label={`Dismiss ${item.title}`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#E5E9F0] dark:text-[#8E99AA] dark:hover:bg-[#222832]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
