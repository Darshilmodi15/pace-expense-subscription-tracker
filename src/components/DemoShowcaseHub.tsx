import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Compass,
  Play,
  Sparkles,
  Square,
} from 'lucide-react';
import { addDays } from '../domain/dates';
import type { DemoScenarioPreset } from '../domain/demo';
import { useApp, type DemoChecklistState } from '../contexts/AppContext';

const SCENARIO_BUTTONS: Array<{
  preset: DemoScenarioPreset;
  label: string;
  hint: string;
}> = [
  { preset: 'healthy', label: 'Healthy Month', hint: 'Balanced pace' },
  { preset: 'overspend', label: 'Overspend Crisis', hint: 'Early warnings' },
  { preset: 'renewal_storm', label: 'Renewal Storm', hint: '5+ due soon' },
  { preset: 'empty', label: 'Empty State', hint: 'Clean slate' },
];

export const DemoShowcaseHub: React.FC = () => {
  const {
    appView,
    today,
    checklist,
    tourOpen,
    tourAutoPlay,
    startTour,
    setTourAutoPlay,
    applyScenarioPreset,
    setWorkspaceMode,
    setActiveScreen,
    setTodayOverride,
    pushToast,
  } = useApp();

  const [expanded, setExpanded] = useState(false);

  if (appView !== 'workspace') return null;

  const checklistItems: Array<{
    key: keyof DemoChecklistState;
    label: string;
    onJump: () => void;
  }> = [
    {
      key: 'safeToSpend',
      label: 'Safe-to-Spend Daily Ring',
      onJump: () => {
        setWorkspaceMode('personal');
        setActiveScreen('overview');
      },
    },
    {
      key: 'forecast',
      label: 'Early Overspend Forecast',
      onJump: () => {
        setWorkspaceMode('personal');
        setActiveScreen('overview');
      },
    },
    {
      key: 'markPaid',
      label: 'Mark Paid & Renewal Radar',
      onJump: () => {
        setWorkspaceMode('personal');
        setActiveScreen('subscriptions');
      },
    },
    {
      key: 'carryOver',
      label: 'Carry-Over Budget Ledger',
      onJump: () => {
        setWorkspaceMode('personal');
        setActiveScreen('budgets');
      },
    },
    {
      key: 'timeTravel',
      label: 'Live Date Time-Travel (+7d)',
      onJump: () => {
        const jumped = addDays(today, 7);
        setTodayOverride(jumped);
        pushToast({ message: `Simulated today jumped to ${jumped}.`, tone: 'info' });
      },
    },
    {
      key: 'csvOrRbac',
      label: 'CSV Import / Business RBAC',
      onJump: () => {
        setWorkspaceMode('business');
        setActiveScreen('business_approvals');
      },
    },
  ];

  const completedCount = checklistItems.filter((item) => checklist[item.key]).length;

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-4 z-40 flex flex-col items-end">
      {expanded && (
        <div
          className="mb-2.5 w-[312px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#E6E4DD] dark:border-[#232F46] bg-white dark:bg-[#111623] p-4 shadow-2xl space-y-4"
          role="region"
          aria-label="Demo Showcase Hub"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#4338CA] dark:text-[#A5B4FC] flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Interactive Demo Hub</span>
              </div>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                Switch scenarios or verify key flows in 60s
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {completedCount}/6
            </span>
          </div>

          {/* 6-Item Judge Checklist */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Evaluation Checklist
            </div>
            <ul className="space-y-1">
              {checklistItems.map((item) => {
                const done = checklist[item.key];
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => {
                        item.onJump();
                        setExpanded(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-[#F8F7F4] dark:hover:bg-[#171F30] transition cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#047857] dark:text-[#34D399]" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
                        )}
                        <span
                          className={`truncate ${
                            done
                              ? 'text-[#0F172A] dark:text-[#F8FAFC] font-medium'
                              : 'text-[#475569] dark:text-[#94A3B8]'
                          }`}
                        >
                          {item.label}
                        </span>
                      </span>
                      <span className="text-[10px] font-semibold text-[#4338CA] dark:text-[#A5B4FC] shrink-0">
                        Go
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* 4 Scenario Presets */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              1-Click Scenario Presets
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {SCENARIO_BUTTONS.map((sc) => (
                <button
                  key={sc.preset}
                  type="button"
                  onClick={() => {
                    applyScenarioPreset(sc.preset, true);
                    setExpanded(false);
                  }}
                  className="rounded-xl border border-[#E6E4DD] dark:border-[#232F46] bg-[#F8F7F4] dark:bg-[#171F30] hover:border-[#4338CA]/50 dark:hover:border-[#6366F1]/50 px-2.5 py-2 text-left transition cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {sc.label}
                  </div>
                  <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">{sc.hint}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Tour & Auto-Play Controls */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E6E4DD] dark:border-[#1E293B]">
            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                startTour(false);
              }}
              className="min-h-[36px] rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F2F1EC] dark:hover:bg-[#171F30] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-[#4338CA] dark:text-[#A5B4FC]" />
              <span>8-Step Tour</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (tourOpen && tourAutoPlay) {
                  setTourAutoPlay(false);
                } else {
                  setExpanded(false);
                  startTour(true);
                }
              }}
              className="min-h-[36px] rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {tourOpen && tourAutoPlay ? (
                <>
                  <Square className="h-3 w-3" />
                  <span>Stop Auto</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span>60s Showcase</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-label="Toggle Demo Showcase Hub"
        className="min-h-[40px] px-3.5 py-2 rounded-full border border-[#4338CA]/30 dark:border-[#6366F1]/45 bg-white/95 dark:bg-[#111623]/95 backdrop-blur-md shadow-lg hover:shadow-xl text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-2 transition cursor-pointer"
      >
        <span className="h-2 w-2 rounded-full bg-[#4338CA] dark:bg-[#6366F1]" aria-hidden="true" />
        <span>Demo Hub</span>
        <span className="font-mono text-[11px] font-bold text-[#4338CA] dark:text-[#A5B4FC]">
          {completedCount}/6
        </span>
        {expanded ? (
          <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
        ) : (
          <ChevronUp className="h-3.5 w-3.5 text-[#64748B]" />
        )}
      </button>
    </div>
  );
};
