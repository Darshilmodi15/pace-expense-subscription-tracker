import React from 'react';
import { AlertTriangle, Download, RotateCcw } from 'lucide-react';
import { STORAGE_KEY } from '../storage/storage';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected interface error occurred.',
    };
  }

  handleDownloadBackup = () => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY) ?? '{}';
      const blob = new Blob([raw], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pace-recovery-backup-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // ignore fallback errors
    }
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F7F4] dark:bg-[#090C14] p-6 text-[#0F172A] dark:text-[#F8FAFC]">
        <div className="max-w-md w-full rounded-2xl border border-[#E6E4DD] dark:border-[#1E293B] bg-white dark:bg-[#111623] p-6 shadow-lg space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF1F2] dark:bg-[#FB7185]/15 text-[#BE123C] dark:text-[#FB7185] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold">Something went wrong</h1>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Your local financial records are safe in browser storage.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#F2F1EC] dark:bg-[#171F30] px-3.5 py-2.5 text-xs font-mono text-[#475569] dark:text-[#94A3B8] break-words">
            {this.state.errorMessage}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleDownloadBackup}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-white dark:bg-[#171F30] text-xs font-semibold hover:bg-[#F2F1EC] dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download JSON Backup
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4338CA] dark:bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#3730A3] dark:hover:bg-[#818CF8] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload PACE
            </button>
          </div>
        </div>
      </div>
    );
  }
}
