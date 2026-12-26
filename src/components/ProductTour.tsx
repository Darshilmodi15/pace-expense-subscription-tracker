import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import type { NavScreen, WorkspaceMode } from '../domain/types';
import { addDays } from '../domain/dates';
import { useApp } from '../contexts/AppContext';

interface TourStepConfig {
  id: string;
  target: string; // data-tour attribute value
  workspace: WorkspaceMode;
  screen: NavScreen;
  eyebrow: string;
  title: string;
  body: string;
  tryLabel?: string;
}

const TOUR_STEPS: TourStepConfig[] = [
  {
    id: 'safe-to-spend',
    target: 'safe-to-spend',
    workspace: 'personal',
    screen: 'overview',
    eyebrow: 'Step 1 of 8 · Proactive Pacing',
    title: 'Safe-to-Spend Daily Ring & Health Score',
    body: 'Instead of only showing past expenses, PACE computes your live daily allowance from available budget, carry-over surplus, and remaining days in the month.',
  },
  {
    id: 'forecast-curve',
    target: 'forecast-curve',
    workspace: 'personal',
    screen: 'overview',
    eyebrow: 'Step 2 of 8 · Early Overspend Radar',
    title: 'Month-End Trajectory & Cautious Mode',
    body: 'Compare your actual spending pace against your available budget ceiling. Toggle Cautious Mode to reserve cash for upcoming subscription renewals automatically.',
    tryLabel: 'Toggle Cautious Mode',
  },
  {
    id: 'renewal-radar',
    target: 'renewal-radar',
    workspace: 'personal',
    screen: 'subscriptions',
    eyebrow: 'Step 3 of 8 · Subscription Intelligence',
    title: 'Renewal Radar, Waste Audit & .ICS Sync',
    body: 'Never get surprised by forgotten auto-debits. Mark renewals paid in 1 click (with billing-day preservation like Jan 31 → Feb 28 → Mar 31) or export to your calendar.',
  },
  {
    id: 'carry-over-ledger',
    target: 'carry-over-ledger',
    workspace: 'personal',
    screen: 'budgets',
    eyebrow: 'Step 4 of 8 · Dynamic Carry-Over',
    title: 'Multi-Month Carry-Over & What-If Sliders',
    body: 'Carry-over is always derived from history—never stale. Drag the What-If reallocation sliders to see how category changes immediately reshape your daily Safe-to-Spend.',
  },
  {
    id: 'time-travel',
    target: 'time-travel',
    workspace: 'personal',
    screen: 'budgets',
    eyebrow: 'Step 5 of 8 · Live Date Engine',
    title: 'Deterministic Date Time-Travel',
    body: 'One IST "today" date drives every budget, renewal countdown, and forecast. Jump forward +7 days to watch upcoming renewals turn urgent and budgets recalculate live.',
    tryLabel: 'Jump +7 Days Now',
  },
  {
    id: 'analytics-charts',
    target: 'analytics-charts',
    workspace: 'personal',
    screen: 'analytics',
    eyebrow: 'Step 6 of 8 · Interactive Analytics Studio',
    title: '3-Chart Visual Financial Studio',
    body: 'Explore clickable SVG Donut slices that filter your ledger, a 6-month Income vs Expense + Net Line combo chart with hover callouts, and category velocity bars.',
  },
  {
    id: 'csv-tools',
    target: 'csv-tools',
    workspace: 'personal',
    screen: 'transactions',
    eyebrow: 'Step 7 of 8 · Power Ledger & Simulator',
    title: 'Bulk Actions, Smart Quick-Add & CSV Safety',
    body: 'Import flexible-header CSVs with 2-step preview and formula-injection protection, or test a planned expense in our "Can I Afford This?" simulator before buying.',
    tryLabel: 'Open Affordability Sim',
  },
  {
    id: 'rbac-approvals',
    target: 'rbac-approvals',
    workspace: 'business',
    screen: 'business_approvals',
    eyebrow: 'Step 8 of 8 · Business Governance',
    title: 'Business Workspace, RBAC & Audit Trail',
    body: 'Switch seamlessly into Business Mode for team expense approvals (blocking self-approval), AR/AP invoicing, treasury reconciliation, and an append-only audit log.',
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const ProductTour: React.FC = () => {
  const {
    appView,
    today,
    workspaceMode,
    activeScreen,
    cautiousMode,
    tourOpen,
    tourStep,
    tourAutoPlay,
    closeTour,
    setTourStep,
    setTourAutoPlay,
    setWorkspaceMode,
    setActiveScreen,
    setCautiousMode,
    setTodayOverride,
    openAffordability,
    pushToast,
  } = useApp();

  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState({ w: 1280, h: 800 });

  const clampedIdx = Math.max(0, Math.min(TOUR_STEPS.length - 1, tourStep));
  const step = TOUR_STEPS[clampedIdx];

  // Navigate to the workspace & screen required by the active step
  useEffect(() => {
    if (!tourOpen || appView !== 'workspace') return;
    if (workspaceMode !== step.workspace) {
      setWorkspaceMode(step.workspace);
    }
    if (activeScreen !== step.screen) {
      setActiveScreen(step.screen);
    }
  }, [tourOpen, appView, step.workspace, step.screen, workspaceMode, activeScreen, setWorkspaceMode, setActiveScreen]);

  const measureTarget = useCallback(() => {
    if (typeof window === 'undefined') return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
    if (!el) {
      setRect(null);
      return;
    }
    const box = el.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) {
      setRect(null);
      return;
    }
    const pad = 8;
    setRect({
      top: Math.max(8, box.top - pad),
      left: Math.max(8, box.left - pad),
      width: Math.min(window.innerWidth - 16, box.width + pad * 2),
      height: Math.min(window.innerHeight - 16, box.height + pad * 2),
    });
  }, [step.target]);

  // Scroll into view and measure on step/screen change (with retries for lazy chunks)
  useLayoutEffect(() => {
    if (!tourOpen || appView !== 'workspace') return;

    const scrollAndMeasure = () => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      if (el) {
        const box = el.getBoundingClientRect();
        const isOutOfView = box.top < 72 || box.bottom > window.innerHeight - 90;
        if (isOutOfView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      measureTarget();
    };

    const t1 = window.setTimeout(scrollAndMeasure, 90);
    const t2 = window.setTimeout(measureTarget, 380);
    const t3 = window.setTimeout(measureTarget, 750);

    const onScrollOrResize = () => measureTarget();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [tourOpen, appView, step.target, activeScreen, workspaceMode, measureTarget]);

  // Keyboard navigation
  useEffect(() => {
    if (!tourOpen || appView !== 'workspace') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeTour();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setTourAutoPlay(false);
        if (clampedIdx < TOUR_STEPS.length - 1) setTourStep(clampedIdx + 1);
        else closeTour();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setTourAutoPlay(false);
        if (clampedIdx > 0) setTourStep(clampedIdx - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tourOpen, appView, clampedIdx, closeTour, setTourStep, setTourAutoPlay]);

  // Auto-play 6s showcase interval
  useEffect(() => {
    if (!tourOpen || !tourAutoPlay || appView !== 'workspace') return;
    const timer = window.setInterval(() => {
      setTourStep(clampedIdx < TOUR_STEPS.length - 1 ? clampedIdx + 1 : 0);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [tourOpen, tourAutoPlay, appView, clampedIdx, setTourStep]);

  if (!tourOpen || appView !== 'workspace') return null;

  const handleDrivenAction = () => {
    setTourAutoPlay(false);
    if (step.id === 'forecast-curve') {
      setCautiousMode(!cautiousMode);
      pushToast({
        message: !cautiousMode
          ? 'Cautious Mode enabled — upcoming renewals reserved from daily budget.'
          : 'Switched back to Standard Safe-to-Spend.',
        tone: 'info',
      });
    } else if (step.id === 'time-travel') {
      const nextDate = addDays(today, 7);
      setTodayOverride(nextDate);
      pushToast({ message: `Time-traveled +7 days to ${nextDate}.`, tone: 'success' });
    } else if (step.id === 'csv-tools') {
      closeTour();
      openAffordability();
    }
  };

  const isMobile = viewport.w < 768;

  // Compute desktop popover placement safely clamped inside viewport
  let desktopStyle: React.CSSProperties = {
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
  };
  if (!isMobile && rect) {
    const cardW = 368;
    const cardH = 250;
    const margin = 16;
    const spaceBelow = viewport.h - (rect.top + rect.height);
    const spaceAbove = rect.top;
    const spaceRight = viewport.w - (rect.left + rect.width);

    let top = rect.top + rect.height + 14;
    let left = rect.left;

    if (spaceBelow >= cardH + 20) {
      top = rect.top + rect.height + 14;
      left = Math.max(margin, Math.min(viewport.w - cardW - margin, rect.left));
    } else if (spaceAbove >= cardH + 20) {
      top = Math.max(margin, rect.top - cardH - 14);
      left = Math.max(margin, Math.min(viewport.w - cardW - margin, rect.left));
    } else if (spaceRight >= cardW + 24) {
      top = Math.max(margin, Math.min(viewport.h - cardH - margin, rect.top));
      left = rect.left + rect.width + 14;
    } else {
      top = Math.max(margin, viewport.h - cardH - 24);
      left = Math.max(margin, viewport.w - cardW - 24);
    }

    desktopStyle = { top, left };
  }

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none"
      role="dialog"
      aria-modal="false"
      aria-label="PACE Guided Product Tour"
    >
      {/* Full-viewport SVG Mask Spotlight Backdrop */}
      <svg
        className="fixed inset-0 w-full h-full pointer-events-none"
        width={viewport.w}
        height={viewport.h}
        aria-hidden="true"
      >
        <defs>
          <mask id="pace-tour-spotlight-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {rect && (
              <rect
                x={rect.left}
                y={rect.top}
                width={rect.width}
                height={rect.height}
                rx="18"
                ry="18"
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(9, 12, 20, 0.72)"
          mask="url(#pace-tour-spotlight-mask)"
        />
        {rect && (
          <rect
            x={rect.left}
            y={rect.top}
            width={rect.width}
            height={rect.height}
            rx="18"
            ry="18"
            fill="none"
            stroke="#6366F1"
            strokeWidth="2.5"
            style={{ filter: 'drop-shadow(0 0 12px rgba(99, 102, 241, 0.65))' }}
          />
        )}
      </svg>

      {/* Tour Card (Desktop auto-positioned popover / Mobile bottom sheet) */}
      <div
        style={isMobile ? undefined : desktopStyle}
        className={`pointer-events-auto fixed rounded-2xl border border-[#4338CA]/35 dark:border-[#6366F1]/50 bg-white dark:bg-[#111623] p-5 shadow-2xl transition-all duration-200 ${
          isMobile
            ? 'inset-x-3 bottom-3 max-w-none'
            : 'w-[368px] max-w-[calc(100vw-2rem)]'
        }`}
      >
        {/* Top Row: Eyebrow + Auto-play toggle + Close */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4338CA] dark:text-[#A5B4FC]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{step.eyebrow}</span>
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTourAutoPlay(!tourAutoPlay)}
              aria-label={tourAutoPlay ? 'Pause auto-play' : 'Start auto-play'}
              className="flex h-7 items-center gap-1 rounded-lg border border-[#E6E4DD] dark:border-[#232F46] px-2 text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] cursor-pointer"
            >
              {tourAutoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{tourAutoPlay ? 'Pause' : 'Auto'}</span>
            </button>
            <button
              type="button"
              onClick={closeTour}
              aria-label="Exit product tour"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F2F1EC] dark:text-[#94A3B8] dark:hover:bg-[#171F30] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <h3 className="mt-2.5 font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          {step.title}
        </h3>
        <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
          {step.body}
        </p>

        {/* Optional Driven Action Button */}
        {step.tryLabel && (
          <button
            type="button"
            onClick={handleDrivenAction}
            className="mt-3 w-full min-h-[38px] rounded-xl border border-[#4338CA]/35 dark:border-[#6366F1]/45 bg-[#EEF2FF] dark:bg-[#6366F1]/18 px-3.5 py-2 text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:bg-[#E0E7FF] dark:hover:bg-[#6366F1]/25 transition cursor-pointer"
          >
            Try Now: {step.tryLabel}
          </button>
        )}

        {/* Step Dots + Controls */}
        <div className="mt-4 pt-3 border-t border-[#E6E4DD] dark:border-[#1E293B] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1" aria-label={`Step ${clampedIdx + 1} of ${TOUR_STEPS.length}`}>
            {TOUR_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to step ${idx + 1}: ${s.title}`}
                onClick={() => {
                  setTourAutoPlay(false);
                  setTourStep(idx);
                }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === clampedIdx
                    ? 'w-5 bg-[#4338CA] dark:bg-[#6366F1]'
                    : 'w-1.5 bg-[#CBD5E1] dark:bg-[#334155]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {clampedIdx > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTourAutoPlay(false);
                  setTourStep(clampedIdx - 1);
                }}
                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTourAutoPlay(false);
                if (clampedIdx < TOUR_STEPS.length - 1) {
                  setTourStep(clampedIdx + 1);
                } else {
                  closeTour();
                  pushToast({
                    message: 'Tour complete! Explore any scenario preset in the Demo Hub.',
                    tone: 'success',
                  });
                }
              }}
              className="min-h-[34px] px-3.5 py-1 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{clampedIdx === TOUR_STEPS.length - 1 ? 'Finish' : 'Next'}</span>
              {clampedIdx < TOUR_STEPS.length - 1 && <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
