import { Plus } from 'lucide-react';
import { DragEvent, FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import {
  ColumnId,
  ColumnMeta,
  PRIORITY_META,
  PRIORITY_ORDER,
  Priority,
  TaskDraft,
  TaskItem,
} from '../types/kanban';
import { addDaysToDateKey, validateTaskTitle } from '../utils/boardLogic';
import { PriorityIcon } from './PriorityIndicator';
import { TaskCard } from './TaskCard';

const COLUMN_VISUALS: Record<
  ColumnId,
  {
    image: string;
    fallbackClass: string;
    barClass: string;
    scrimClass: string;
  }
> = {
  [ColumnId.Backlog]: {
    image: '/src/assets/images/col_backlog_art_1798048667108.jpg',
    fallbackClass: 'from-[#475569] to-[#334155]',
    barClass: 'bg-[#64748B]',
    scrimClass: 'from-[#1E293B]/80 via-[#1E293B]/45 to-transparent',
  },
  [ColumnId.Today]: {
    image: '/src/assets/images/col_today_art_1798048666428.jpg',
    fallbackClass: 'from-[#B45309] to-[#78350F]',
    barClass: 'bg-[#D97706]',
    scrimClass: 'from-[#451A03]/78 via-[#451A03]/40 to-transparent',
  },
  [ColumnId.InProgress]: {
    image: '/src/assets/images/col_progress_art_1798048668044.jpg',
    fallbackClass: 'from-[#1D4ED8] to-[#1E3A8A]',
    barClass: 'bg-[#2563EB]',
    scrimClass: 'from-[#172554]/80 via-[#1E3A8A]/45 to-transparent',
  },
  [ColumnId.Done]: {
    image: '/src/assets/images/col_done_art_1798048666475.jpg',
    fallbackClass: 'from-[#047857] to-[#064E3B]',
    barClass: 'bg-[#059669]',
    scrimClass: 'from-[#064E3B]/82 via-[#064E3B]/45 to-transparent',
  },
};

function EmptyGraphic({ isFiltering }: { isFiltering: boolean }) {
  if (isFiltering) {
    return (
      <svg
        width="56"
        height="48"
        viewBox="0 0 56 48"
        fill="none"
        aria-hidden="true"
        className="mb-2 text-[#94A3B8]"
      >
        <circle cx="24" cy="21" r="11" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 2.5" />
        <path d="M32 29L41 38" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M20 21H28" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg
      width="64"
      height="48"
      viewBox="0 0 64 48"
      fill="none"
      aria-hidden="true"
      className="mb-2 text-[#94A3B8]"
    >
      <rect x="8" y="10" width="48" height="28" rx="6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" />
      <rect x="16" y="18" width="22" height="4" rx="2" fill="currentColor" opacity="0.35" />
      <rect x="16" y="26" width="32" height="3" rx="1.5" fill="currentColor" opacity="0.22" />
    </svg>
  );
}

interface KanbanColumnProps {
  column: ColumnMeta;
  columnIndex: number;
  totalColumns: number;
  tasks: TaskItem[];
  totalInColumn: number;
  totalBoardTasks: number;
  isFiltering: boolean;
  todayKey: string;
  focusedTaskId: string | null;
  draggingTaskId: string | null;
  isColumnDropActive: boolean;
  dropIndicator: { taskId: string; position: 'before' | 'after' } | null;
  quickAddOpen: boolean;
  onToggleQuickAdd: (columnId: ColumnId, open: boolean) => void;
  onQuickCreate: (draft: TaskDraft) => boolean;
  onClearFilters: () => void;
  onFocusTask: (taskId: string) => void;
  onOpenTask: (taskId: string) => void;
  onStepColumn: (taskId: string, direction: -1 | 1) => void;
  onCardKeyDown: (e: KeyboardEvent<HTMLElement>, task: TaskItem) => void;
  onDragStart: (e: DragEvent<HTMLElement>, task: TaskItem) => void;
  onCardDragOver: (e: DragEvent<HTMLElement>, task: TaskItem) => void;
  onCardDrop: (e: DragEvent<HTMLElement>, task: TaskItem) => void;
  onColumnDragOver: (e: DragEvent<HTMLElement>, columnId: ColumnId) => void;
  onColumnDragLeave: (e: DragEvent<HTMLElement>, columnId: ColumnId) => void;
  onColumnDrop: (e: DragEvent<HTMLElement>, columnId: ColumnId) => void;
  onDragEnd: () => void;
  registerCardRef: (taskId: string, node: HTMLElement | null) => void;
}

export function KanbanColumn({
  column,
  columnIndex,
  totalColumns,
  tasks,
  totalInColumn,
  totalBoardTasks,
  isFiltering,
  todayKey,
  focusedTaskId,
  draggingTaskId,
  isColumnDropActive,
  dropIndicator,
  quickAddOpen,
  onToggleQuickAdd,
  onQuickCreate,
  onClearFilters,
  onFocusTask,
  onOpenTask,
  onStepColumn,
  onCardKeyDown,
  onDragStart,
  onCardDragOver,
  onCardDrop,
  onColumnDragOver,
  onColumnDragLeave,
  onColumnDrop,
  onDragEnd,
  registerCardRef,
}: KanbanColumnProps) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>(Priority.Medium);
  const [dueOption, setDueOption] = useState<'none' | 'today' | 'tomorrow'>(
    column.id === ColumnId.Today ? 'today' : 'none',
  );
  const [error, setError] = useState<string | null>(null);
  const [headerImgFailed, setHeaderImgFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const visual = COLUMN_VISUALS[column.id];
  const sharePct =
    totalBoardTasks > 0 ? Math.round((totalInColumn / totalBoardTasks) * 100) : 0;

  useEffect(() => {
    if (quickAddOpen) {
      inputRef.current?.focus();
      requestAnimationFrame(() => {
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } else {
      setError(null);
    }
  }, [quickAddOpen]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationError = validateTaskTitle(title);
    if (validationError) {
      setError(validationError);
      inputRef.current?.focus();
      return;
    }

    const dueDate =
      dueOption === 'today'
        ? todayKey
        : dueOption === 'tomorrow'
          ? addDaysToDateKey(todayKey, 1)
          : null;

    const ok = onQuickCreate({
      title,
      columnId: column.id,
      priority,
      dueDate,
    });
    if (ok) {
      setTitle('');
      setError(null);
      inputRef.current?.focus();
      requestAnimationFrame(() => {
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  };

  const countLabel = isFiltering
    ? `${tasks.length}/${totalInColumn}`
    : `${tasks.length}`;

  return (
    <section
      data-column-id={column.id}
      aria-label={`${column.title} column, ${tasks.length} ${
        tasks.length === 1 ? 'task' : 'tasks'
      }`}
      onDragOver={(e) => onColumnDragOver(e, column.id)}
      onDragLeave={(e) => onColumnDragLeave(e, column.id)}
      onDrop={(e) => onColumnDrop(e, column.id)}
      className={`flex min-h-[340px] flex-col overflow-hidden rounded-2xl border transition-[border-color,background-color,box-shadow] duration-150 ${
        isColumnDropActive
          ? 'border-[#2563EB] bg-[#EFF6FF]/90 shadow-[0_0_0_3px_rgba(37,99,235,0.14)]'
          : 'border-[#DCE2EA] bg-[#F5F7FA]/92 shadow-[0_2px_10px_rgba(15,23,42,0.04)] backdrop-blur-sm'
      }`}
    >
      {/* Graphical column art header banner */}
      <div
        className={`relative h-[78px] w-full overflow-hidden bg-gradient-to-br ${visual.fallbackClass}`}
      >
        {!headerImgFailed && (
          <img
            src={visual.image}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setHeaderImgFailed(true)}
            className="h-full w-full object-cover object-center transition-transform duration-500"
          />
        )}
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-t ${visual.scrimClass}`}
        />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 px-3.5 pb-2.5">
          <div className="flex min-w-0 items-baseline gap-2">
            <h2 className="truncate font-display text-[15px] font-semibold tracking-[-0.01em] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
              {column.title}
            </h2>
            <span
              data-testid={`column-count-${column.id}`}
              className="font-mono text-[12px] font-medium text-white/85 tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
            >
              {countLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onToggleQuickAdd(column.id, !quickAddOpen)}
            aria-label={`Add task to ${column.title}`}
            title={`Quick add to ${column.title}`}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/90 text-[#0F172A] shadow-sm transition-colors hover:bg-white"
          >
            <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Thin workflow share progress meter */}
      <div className="h-[3px] w-full bg-[#E2E8F0]" aria-hidden="true">
        <div
          className={`h-full transition-[width] duration-300 ease-out ${visual.barClass}`}
          style={{ width: `${sharePct}%` }}
        />
      </div>

      {/* Inner column workspace */}
      <div className="flex flex-1 flex-col p-3">
        {/* Cards stack */}
        <div className="flex flex-1 flex-col gap-2.5">
          {tasks.length > 0 ? (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                todayKey={todayKey}
                isFocused={focusedTaskId === task.id}
                isDragging={draggingTaskId === task.id}
                dropPosition={
                  dropIndicator?.taskId === task.id ? dropIndicator.position : null
                }
                canMoveLeft={columnIndex > 0}
                canMoveRight={columnIndex < totalColumns - 1}
                onFocusTask={onFocusTask}
                onOpenTask={onOpenTask}
                onStepColumn={onStepColumn}
                onCardKeyDown={onCardKeyDown}
                onDragStart={onDragStart}
                onDragOver={onCardDragOver}
                onDrop={onCardDrop}
                onDragEnd={onDragEnd}
                registerRef={registerCardRef}
              />
            ))
          ) : (
            <div
              className={`flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center transition-colors ${
                isColumnDropActive
                  ? 'border-[#2563EB] bg-white/80'
                  : 'border-[#CFD6E1] bg-white/60'
              }`}
            >
              <EmptyGraphic isFiltering={isFiltering} />
              {isFiltering ? (
                <>
                  <p className="text-xs font-medium text-[#475569]">
                    No matching tasks
                  </p>
                  <button
                    type="button"
                    onClick={onClearFilters}
                    className="mt-1.5 text-xs font-medium text-[#2563EB] hover:underline"
                  >
                    Clear filters
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs font-medium text-[#475569]">
                    {isColumnDropActive
                      ? `Drop to move to ${column.title}`
                      : column.description}
                  </p>
                  {!quickAddOpen && !isColumnDropActive && (
                    <button
                      type="button"
                      onClick={() => onToggleQuickAdd(column.id, true)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add task
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Inline quick-add composer */}
        <div className="mt-3">
          {quickAddOpen ? (
            <form
              ref={formRef}
              onSubmit={handleSubmit}
              className="rounded-xl border border-[#CBD5E1] bg-white p-3 shadow-[0_4px_14px_rgba(15,23,42,0.08)]"
            >
              <label htmlFor={`quick-add-${column.id}`} className="sr-only">
                New task title for {column.title}
              </label>
              <input
                ref={inputRef}
                id={`quick-add-${column.id}`}
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    setTitle('');
                    setError(null);
                    onToggleQuickAdd(column.id, false);
                  }
                }}
                placeholder="Task title..."
                maxLength={140}
                className="h-9 w-full rounded-lg border border-[#D5DCE6] bg-[#F8FAFC] px-2.5 text-sm text-[#14181F] placeholder:text-[#64748B] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              />
              {error && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                  {error}
                </p>
              )}

              {/* Row 1: Priority icons + quick due toggle */}
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {PRIORITY_ORDER.map((p) => {
                    const meta = PRIORITY_META[p];
                    const active = priority === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriority(p)}
                        aria-label={`Set priority ${meta.label}`}
                        aria-pressed={active}
                        title={meta.label}
                        className={`flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${
                          active
                            ? meta.activeButtonClass
                            : 'border-transparent text-[#64748B] hover:bg-[#F1F4F8]'
                        }`}
                      >
                        <PriorityIcon priority={p} className="h-3.5 w-3.5" />
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDueOption((cur) =>
                      cur === 'none' ? 'today' : cur === 'today' ? 'tomorrow' : 'none',
                    )
                  }
                  className={`h-7 rounded-md border px-2 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    dueOption === 'today'
                      ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                      : dueOption === 'tomorrow'
                        ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F4F8]'
                  }`}
                >
                  {dueOption === 'none'
                    ? 'No date'
                    : dueOption === 'today'
                      ? 'Due Today'
                      : 'Tomorrow'}
                </button>
              </div>

              {/* Row 2: Dedicated action bar */}
              <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-[#EEF1F5] pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setTitle('');
                    setError(null);
                    onToggleQuickAdd(column.id, false);
                  }}
                  className="h-8 rounded-lg border border-[#D5DCE6] bg-white px-3 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-8 rounded-lg bg-[#2563EB] px-3 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8]"
                >
                  Add task
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => onToggleQuickAdd(column.id, true)}
              className="flex h-9 w-full items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[#475569] transition-colors hover:bg-[#E2E8F0]/80 hover:text-[#14181F]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add task</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
