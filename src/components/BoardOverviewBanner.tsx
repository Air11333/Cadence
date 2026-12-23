import { useState } from 'react';
import {
  ColumnId,
  PRIORITY_META,
  PRIORITY_ORDER,
  Priority,
  TaskItem,
} from '../types/kanban';
import { getDueStatus } from '../utils/boardLogic';
import { PriorityIcon } from './PriorityIndicator';

interface BoardOverviewBannerProps {
  tasks: TaskItem[];
  todayKey: string;
  activePriorityFilter: Priority | 'all';
  onFilterByPriority: (priority: Priority | 'all') => void;
  onShowOverdue: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_kanban_backdrop_1798048666472.jpg';

export function BoardOverviewBanner({
  tasks,
  todayKey,
  activePriorityFilter,
  onFilterByPriority,
  onShowOverdue,
}: BoardOverviewBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const total = tasks.length;
  const doneCount = tasks.filter((t) => t.columnId === ColumnId.Done).length;
  const inProgressCount = tasks.filter((t) => t.columnId === ColumnId.InProgress).length;
  const todayDueCount = tasks.filter(
    (t) => getDueStatus(t, todayKey) === 'today',
  ).length;
  const overdueCount = tasks.filter(
    (t) => getDueStatus(t, todayKey) === 'overdue',
  ).length;

  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  const priorityCounts: Record<Priority, number> = {
    [Priority.Urgent]: 0,
    [Priority.High]: 0,
    [Priority.Medium]: 0,
    [Priority.Low]: 0,
  };
  for (const t of tasks) {
    priorityCounts[t.priority] += 1;
  }

  return (
    <section
      aria-label="Board visual overview"
      className="relative overflow-hidden border-b border-[#DCE2EA] bg-gradient-to-br from-[#F4F6FA] via-[#E8EDF5] to-[#DCE4F0]"
    >
      {/* Background studio photograph with resilient fallback */}
      {!imgFailed && (
        <img
          src={HERO_IMAGE}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_45%]"
        />
      )}

      {/* Measured contrast scrim so left typography and charts remain razor-sharp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#F8FAFC]/96 via-[#F1F5F9]/90 to-[#F1F5F9]/75 lg:via-[#F1F5F9]/88 lg:to-[#E2E8F0]/35"
      />

      <div className="relative z-10 flex flex-col gap-5 px-4 py-5 md:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:py-6">
        {/* Left: Progress ring + editorial heading + concise summary */}
        <div className="flex items-center gap-4">
          {/* Live SVG Progress Ring */}
          <div
            className="relative flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full bg-white/95 shadow-[0_4px_14px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]"
            aria-label={`${pct}% completed: ${doneCount} of ${total} tasks done`}
          >
            <svg className="h-[64px] w-[64px] -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="5.5"
              />
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="#059669"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>
            <span className="absolute font-mono text-[13px] font-semibold text-[#0F172A] tabular-nums">
              {pct}%
            </span>
          </div>

          <div className="min-w-0">
            <h1 className="font-display text-xl font-bold tracking-[-0.025em] text-[#0F172A] sm:text-2xl">
              Workflow Studio
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#334155] tabular-nums sm:text-[13px]">
              <span>
                <strong className="font-semibold text-[#0F172A]">{doneCount}</strong> of{' '}
                {total} completed
              </span>
              <span aria-hidden="true" className="text-[#94A3B8]">
                ·
              </span>
              <span>
                <strong className="font-semibold text-[#1D4ED8]">{inProgressCount}</strong> in
                progress
              </span>
              <span aria-hidden="true" className="text-[#94A3B8]">
                ·
              </span>
              <span>
                <strong className="font-semibold text-[#B45309]">{todayDueCount}</strong> due
                today
              </span>
              {overdueCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-[#94A3B8]">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={onShowOverdue}
                    className="font-semibold text-[#B91C1C] underline-offset-2 hover:underline"
                  >
                    {overdueCount} overdue
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Interactive Priority Distribution Chart Card */}
        <div
          role="group"
          aria-label="Priority distribution chart"
          className="w-full max-w-md rounded-xl border border-white/85 bg-white/92 p-3.5 shadow-[0_6px_22px_rgba(15,23,42,0.08)] backdrop-blur-md lg:w-[424px] shrink-0"
        >
          <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[#475569]">
            <span>Priority mix</span>
            {activePriorityFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => onFilterByPriority('all')}
                className="text-[#2563EB] hover:underline"
              >
                Show all
              </button>
            ) : (
              <span className="tabular-nums">{total} total</span>
            )}
          </div>

          {/* Stacked proportional bar */}
          <div
            aria-hidden="true"
            className="mb-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
          >
            {total > 0 &&
              PRIORITY_ORDER.map((priority) => {
                const count = priorityCounts[priority];
                if (count === 0) return null;
                const widthPct = (count / total) * 100;
                const meta = PRIORITY_META[priority];
                const dimmed =
                  activePriorityFilter !== 'all' && activePriorityFilter !== priority;
                return (
                  <div
                    key={priority}
                    className={`h-full transition-all duration-300 ${meta.swatchClass} ${
                      dimmed ? 'opacity-25' : 'opacity-100'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                );
              })}
          </div>

          {/* Interactive priority legend buttons */}
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {PRIORITY_ORDER.map((priority) => {
              const meta = PRIORITY_META[priority];
              const count = priorityCounts[priority];
              const active = activePriorityFilter === priority;
              return (
                <button
                  key={priority}
                  type="button"
                  onClick={() => onFilterByPriority(active ? 'all' : priority)}
                  aria-pressed={active}
                  className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-left transition-colors sm:px-2 sm:py-1 ${
                    active
                      ? meta.activeButtonClass
                      : 'border-transparent bg-[#F8FAFC]/85 text-[#334155] hover:border-[#E2E8F0] hover:bg-white'
                  }`}
                >
                  <span className={`inline-flex items-center gap-1 text-[11px] font-medium ${meta.textClass}`}>
                    <PriorityIcon priority={priority} className="h-3 w-3 shrink-0" />
                    <span className="truncate">{meta.label}</span>
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[#0F172A] tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
