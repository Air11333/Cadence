import { ArrowLeft, ArrowRight, Calendar, GripVertical, Pencil } from 'lucide-react';
import { DragEvent, KeyboardEvent } from 'react';
import { COLUMNS, ColumnId, DueStatus, PRIORITY_META, TaskItem } from '../types/kanban';
import { formatDueDate } from '../utils/boardLogic';
import { PriorityIndicator } from './PriorityIndicator';

interface TaskCardProps {
  task: TaskItem;
  todayKey: string;
  isFocused: boolean;
  isDragging: boolean;
  dropPosition: 'before' | 'after' | null;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  onFocusTask: (taskId: string) => void;
  onOpenTask: (taskId: string) => void;
  onStepColumn: (taskId: string, direction: -1 | 1) => void;
  onCardKeyDown: (e: KeyboardEvent<HTMLElement>, task: TaskItem) => void;
  onDragStart: (e: DragEvent<HTMLElement>, task: TaskItem) => void;
  onDragOver: (e: DragEvent<HTMLElement>, task: TaskItem) => void;
  onDrop: (e: DragEvent<HTMLElement>, task: TaskItem) => void;
  onDragEnd: () => void;
  registerRef: (taskId: string, node: HTMLElement | null) => void;
}

function getDueTextClass(status: DueStatus): string {
  switch (status) {
    case 'overdue':
      return 'text-[#B91C1C] font-medium';
    case 'today':
      return 'text-[#B45309] font-medium';
    case 'soon':
      return 'text-[#334155]';
    case 'completed':
      return 'text-[#64748B]';
    case 'upcoming':
      return 'text-[#475569]';
    case 'none':
      return 'text-[#64748B]';
  }
}

export function TaskCard({
  task,
  todayKey,
  isFocused,
  isDragging,
  dropPosition,
  canMoveLeft,
  canMoveRight,
  onFocusTask,
  onOpenTask,
  onStepColumn,
  onCardKeyDown,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  registerRef,
}: TaskCardProps) {
  const due = formatDueDate(task.dueDate, task.columnId, todayKey);
  const colIdx = COLUMNS.findIndex((c) => c.id === task.columnId);
  const prevColTitle = colIdx > 0 ? COLUMNS[colIdx - 1].title : '';
  const nextColTitle = colIdx < COLUMNS.length - 1 ? COLUMNS[colIdx + 1].title : '';
  const isDone = task.columnId === ColumnId.Done;
  const priorityMeta = PRIORITY_META[task.priority];

  return (
    <div className="relative">
      {dropPosition === 'before' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[6px] inset-x-1 z-10 h-[2.5px] rounded-full bg-[#2563EB]"
        />
      )}
      <article
        ref={(node) => registerRef(task.id, node)}
        data-task-id={task.id}
        data-task-key={task.key}
        tabIndex={isFocused ? 0 : -1}
        draggable
        onFocus={() => onFocusTask(task.id)}
        onKeyDown={(e) => onCardKeyDown(e, task)}
        onDragStart={(e) => onDragStart(e, task)}
        onDragOver={(e) => onDragOver(e, task)}
        onDrop={(e) => onDrop(e, task)}
        onDragEnd={onDragEnd}
        aria-label={`${task.key}: ${task.title}. Priority ${task.priority}. ${due.text}. Press Enter to edit or Shift and Arrow keys to move.`}
        className={`group relative overflow-hidden rounded-xl border bg-white text-left transition-[border-color,box-shadow,opacity,transform] duration-150 cursor-grab active:cursor-grabbing focus:outline-none focus-visible:border-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB]/25 ${
          isDragging
            ? 'opacity-45 scale-[0.985] border-[#93C5FD] shadow-none'
            : 'border-[#DCE2EA] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:-translate-y-[1px] hover:border-[#C2CBD8] hover:shadow-[0_6px_16px_rgba(15,23,42,0.08)]'
        }`}
      >
        {/* Subtle full-width top priority color ribbon */}
        <div
          aria-hidden="true"
          className={`h-[3px] w-full ${
            isDone ? 'bg-[#059669]/55' : `${priorityMeta.swatchClass} opacity-80`
          }`}
        />

        <div className="p-3.5 pt-3">
          {/* Top row: grip · key · label + quick actions (revealed on hover/focus-within) */}
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1 text-[11px] text-[#64748B]">
              <GripVertical
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0 -ml-1 text-[#CBD5E1] transition-colors group-hover:text-[#94A3B8]"
              />
              <span className="font-mono font-medium shrink-0 tabular-nums">
                {task.key}
              </span>
              {task.label && (
                <>
                  <span aria-hidden="true" className="text-[#CBD5E1]">
                    ·
                  </span>
                  <span className="truncate font-normal text-[#64748B]">
                    {task.label}
                  </span>
                </>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-0.5 opacity-100 md:opacity-0 md:transition-opacity md:duration-150 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
              {canMoveLeft && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.stopPropagation();
                    onStepColumn(task.id, -1);
                  }}
                  aria-label={`Move ${task.key} to ${prevColTitle}`}
                  title={`Move to ${prevColTitle} ([)`}
                  className="flex h-6 w-6 items-center justify-center rounded text-[#64748B] transition-colors hover:bg-[#F1F4F8] hover:text-[#14181F]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              {canMoveRight && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.stopPropagation();
                    onStepColumn(task.id, 1);
                  }}
                  aria-label={`Move ${task.key} to ${nextColTitle}`}
                  title={`Move to ${nextColTitle} (])`}
                  className="flex h-6 w-6 items-center justify-center rounded text-[#64748B] transition-colors hover:bg-[#F1F4F8] hover:text-[#14181F]"
                >
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenTask(task.id);
                }}
                aria-label={`Edit ${task.key}: ${task.title}`}
                title="Edit task (Enter)"
                className="flex h-6 w-6 items-center justify-center rounded text-[#64748B] transition-colors hover:bg-[#F1F4F8] hover:text-[#14181F]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Task title (clickable button for accessibility) */}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onOpenTask(task.id)}
            className={`mb-2.5 block w-full text-left text-[14px] font-medium leading-[1.4] tracking-[-0.005em] ${
              isDone ? 'text-[#64748B] line-through decoration-[#CBD5E1]' : 'text-[#14181F]'
            } hover:text-[#1D4ED8] transition-colors`}
          >
            {task.title}
          </button>

          {/* Quiet unboxed metadata row — priority + due date cleanly aligned */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-tight">
            <PriorityIndicator priority={task.priority} />

            {task.dueDate && (
              <>
                <span aria-hidden="true" className="text-[#CBD5E1]">
                  ·
                </span>
                <span
                  className={`inline-flex items-center gap-1 whitespace-nowrap tabular-nums ${getDueTextClass(
                    due.status,
                  )}`}
                >
                  <Calendar className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
                  <span>{due.text}</span>
                </span>
              </>
            )}
          </div>
        </div>
      </article>
      {dropPosition === 'after' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[5px] inset-x-1 z-10 h-[2px] rounded-full bg-[#2563EB]"
        />
      )}
    </div>
  );
}
