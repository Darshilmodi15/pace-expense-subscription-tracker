import React, { useEffect } from 'react';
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

  useEffect(() => {
    if (!notificationsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotificationsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [notificationsOpen, setNotificationsOpen]);

  if (!notificationsOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#090C14]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      onClick={() => setNotificationsOpen(false)}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#E6E4DD] bg-white shadow-2xl dark:border-[#1E293B] dark:bg-[#111623]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6E4DD] px-5 py-4 dark:border-[#1E293B]">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-[#4338CA] dark:text-[#818CF8]" />
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Actionable Alerts
            </h2>
            {notifications.length > 0 && (
              <span className="font-mono text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                ({notifications.length})
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={clearAllNotifications}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#4338CA] hover:bg-[#EEF2FF] dark:text-[#A5B4FC] dark:hover:bg-[#6366F1]/15 cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Clear all</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setNotificationsOpen(false)}
              aria-label="Close notifications"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F2F1EC] dark:text-[#94A3B8] dark:hover:bg-[#171F30] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {notifications.length === 0 ? (
            <div className="rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] p-8 text-center dark:border-[#1E293B] dark:bg-[#171F30]">
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                You&apos;re all caught up
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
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
                  ? 'text-[#BE123C] dark:text-[#FB7185]'
                  : item.severity === 'warning'
                    ? 'text-[#B45309] dark:text-[#FBBF24]'
                    : 'text-[#4338CA] dark:text-[#818CF8]';

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] p-3.5 transition hover:border-[#4338CA]/40 dark:border-[#232F46] dark:bg-[#171F30]"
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
                        className="text-left text-sm font-semibold text-[#0F172A] hover:underline dark:text-[#F8FAFC] cursor-pointer"
                      >
                        {item.title}
                      </button>
                      <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {item.detail}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => dismissNotification(item.id)}
                      aria-label={`Dismiss ${item.title}`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#E6E4DD] dark:text-[#94A3B8] dark:hover:bg-[#232F46] cursor-pointer"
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
