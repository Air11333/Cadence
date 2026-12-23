import { Calendar, ChevronDown, Search, X } from 'lucide-react';
import { RefObject } from 'react';
import {
  BoardFilters,
  DueFilter,
  PRIORITY_META,
  PRIORITY_ORDER,
  Priority,
} from '../types/kanban';
import { hasActiveFilters } from '../utils/boardLogic';
import { PriorityIcon } from './PriorityIndicator';

interface ToolbarProps {
  filters: BoardFilters;
  totalTasks: number;
  visibleCount: number;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onPriorityChange: (priority: Priority | 'all') => void;
  onDueChange: (due: DueFilter) => void;
  onResetFilters: () => void;
  onOpenShortcuts: () => void;
}

export function Toolbar({
  filters,
  totalTasks,
  visibleCount,
  searchInputRef,
  onSearchChange,
  onPriorityChange,
  onDueChange,
  onResetFilters,
  onOpenShortcuts,
}: ToolbarProps) {
  const filtering = hasActiveFilters(filters);

  return (
    <section
      aria-label="Board filters and search"
      className="border-b border-[#DCE2EA] bg-white px-4 py-3 md:px-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Search & filters */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          {/* Instant search input */}
          <div className="relative w-full sm:w-64 lg:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              role="searchbox"
              value={filters.search}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  if (filters.search) {
                    e.stopPropagation();
                    onSearchChange('');
                  } else {
                    (e.currentTarget as HTMLInputElement).blur();
                  }
                }
              }}
              placeholder="Search tasks, labels, IDs..."
              aria-label="Search tasks"
              className="h-9 w-full rounded-lg border border-[#D5DCE6] bg-[#F8FAFC] pl-9 pr-10 text-sm text-[#14181F] placeholder:text-[#64748B] transition-colors hover:border-[#BCC5D1] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            {filters.search ? (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-[#64748B] hover:bg-[#E2E6EC] hover:text-[#14181F]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-[#D5DCE6] bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#64748B]"
              >
                /
              </kbd>
            )}
          </div>

          {/* Priority segmented filter */}
          <div
            role="group"
            aria-label="Filter by priority"
            className="flex items-center gap-0.5 overflow-x-auto rounded-lg bg-[#F1F4F8] p-1"
          >
            <button
              type="button"
              onClick={() => onPriorityChange('all')}
              aria-pressed={filters.priority === 'all'}
              className={`h-7 whitespace-nowrap shrink-0 rounded-md px-2.5 text-xs font-medium transition-colors ${
                filters.priority === 'all'
                  ? 'bg-white text-[#14181F] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                  : 'text-[#475569] hover:text-[#14181F]'
              }`}
            >
              All
            </button>
            {PRIORITY_ORDER.map((priority) => {
              const meta = PRIORITY_META[priority];
              const active = filters.priority === priority;
              return (
                <button
                  key={priority}
                  type="button"
                  onClick={() => onPriorityChange(active ? 'all' : priority)}
                  aria-pressed={active}
                  className={`inline-flex h-7 whitespace-nowrap shrink-0 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors ${
                    active
                      ? `bg-white ${meta.textClass} shadow-[0_1px_2px_rgba(15,23,42,0.08)]`
                      : 'text-[#475569] hover:text-[#14181F]'
                  }`}
                >
                  <PriorityIcon priority={priority} className="h-3.5 w-3.5 shrink-0" />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

          {/* Due date filter */}
          <div className="relative inline-flex w-full items-center sm:w-auto">
            <Calendar
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#64748B]"
              aria-hidden="true"
            />
            <select
              aria-label="Filter by due date"
              value={filters.due}
              onChange={(e) => onDueChange(e.target.value as DueFilter)}
              className="h-9 w-full cursor-pointer appearance-none rounded-lg border border-[#D5DCE6] bg-white pl-8 pr-8 text-xs font-medium text-[#334155] transition-colors hover:border-[#BCC5D1] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 sm:w-auto"
            >
              <option value="all">All due dates</option>
              <option value="overdue">Overdue</option>
              <option value="today">Due today</option>
              <option value="week">Due within 7 days</option>
              <option value="none">No due date</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#64748B]"
              aria-hidden="true"
            />
          </div>

          {filtering && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-2 text-xs font-medium text-[#2563EB] transition-colors hover:bg-[#EFF6FF]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Reset filters
            </button>
          )}
        </div>

        {/* Right slot: active filter readout or clean keyboard shortcut cue */}
        <div className="flex items-center gap-2 text-xs text-[#64748B] tabular-nums whitespace-nowrap shrink-0">
          {filtering && (
            <>
              <span className="font-medium text-[#334155]">
                Showing {visibleCount} of {totalTasks}
              </span>
              <span aria-hidden="true" className="hidden text-[#CBD5E1] xl:inline">
                ·
              </span>
            </>
          )}
          <button
            type="button"
            onClick={onOpenShortcuts}
            className="hidden items-center gap-1.5 rounded-md px-1.5 py-1 text-[#64748B] transition-colors hover:bg-[#F1F4F8] hover:text-[#14181F] xl:inline-flex"
          >
            <kbd className="rounded border border-[#D5DCE6] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#475569]">
              C
            </kbd>
            <span>new</span>
            <span aria-hidden="true" className="text-[#CBD5E1]">
              ·
            </span>
            <kbd className="rounded border border-[#D5DCE6] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#475569]">
              ←/→
            </kbd>
            <span>navigate</span>
            <span aria-hidden="true" className="text-[#CBD5E1]">
              ·
            </span>
            <kbd className="rounded border border-[#D5DCE6] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#475569]">
              ?
            </kbd>
            <span>shortcuts</span>
          </button>
        </div>
      </div>
    </section>
  );
}
