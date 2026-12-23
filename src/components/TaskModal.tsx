import { Calendar, ChevronDown, Trash2, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  COLUMNS,
  ColumnId,
  PRIORITY_META,
  PRIORITY_ORDER,
  Priority,
  SUGGESTED_LABELS,
  TaskDraft,
  TaskItem,
} from '../types/kanban';
import { addDaysToDateKey, validateTaskTitle } from '../utils/boardLogic';
import { PriorityIcon } from './PriorityIndicator';

interface TaskModalProps {
  mode: 'create' | 'edit';
  isOpen: boolean;
  initialColumnId: ColumnId;
  task: TaskItem | null;
  todayKey: string;
  onClose: () => void;
  onSaveCreate: (draft: TaskDraft) => boolean;
  onSaveEdit: (taskId: string, draft: TaskDraft) => boolean;
  onDelete: (taskId: string) => void;
}

export function TaskModal({
  mode,
  isOpen,
  initialColumnId,
  task,
  todayKey,
  onClose,
  onSaveCreate,
  onSaveEdit,
  onDelete,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [columnId, setColumnId] = useState<ColumnId>(initialColumnId);
  const [priority, setPriority] = useState<Priority>(Priority.Medium);
  const [dueDate, setDueDate] = useState<string>('');
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && task) {
      setTitle(task.title);
      setDescription(task.description);
      setColumnId(task.columnId);
      setPriority(task.priority);
      setDueDate(task.dueDate ?? '');
      setLabel(task.label);
    } else {
      setTitle('');
      setDescription('');
      setColumnId(initialColumnId);
      setPriority(Priority.Medium);
      setDueDate(initialColumnId === ColumnId.Today ? todayKey : '');
      setLabel('');
    }
    setError(null);
    const frame = requestAnimationFrame(() => titleInputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [isOpen, mode, task, initialColumnId, todayKey]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationError = validateTaskTitle(title);
    if (validationError) {
      setError(validationError);
      titleInputRef.current?.focus();
      return;
    }

    const draft: TaskDraft = {
      title,
      description,
      columnId,
      priority,
      dueDate: dueDate || null,
      label,
    };

    const ok =
      mode === 'edit' && task
        ? onSaveEdit(task.id, draft)
        : onSaveCreate(draft);
    if (ok) {
      onClose();
    }
  };

  const quickDates = [
    { label: 'Today', value: todayKey },
    { label: 'Tomorrow', value: addDaysToDateKey(todayKey, 1) },
    { label: '+3 days', value: addDaysToDateKey(todayKey, 3) },
    { label: 'Next week', value: addDaysToDateKey(todayKey, 7) },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0F172A]/40 p-4 pt-12 backdrop-blur-[2px] md:pt-20"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-[#DCE2EA] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.16)]">
        <div className="flex items-center justify-between border-b border-[#E2E6EC] px-5 py-3.5">
          <div className="flex items-baseline gap-2">
            <h2
              id="task-modal-title"
              className="font-display text-base font-semibold text-[#14181F]"
            >
              {mode === 'edit' ? 'Edit Task' : 'New Task'}
            </h2>
            {mode === 'edit' && task && (
              <span className="font-mono text-xs text-[#64748B]">{task.key}</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F1F4F8] hover:text-[#14181F]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Title */}
          <div>
            <label
              htmlFor="task-title-input"
              className="mb-1.5 block text-xs font-medium text-[#334155]"
            >
              Title
            </label>
            <input
              ref={titleInputRef}
              id="task-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="What needs to get done?"
              maxLength={140}
              className={`h-10 w-full rounded-lg border bg-white px-3 text-sm text-[#14181F] placeholder:text-[#64748B] focus:outline-none focus:ring-2 ${
                error
                  ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                  : 'border-[#D5DCE6] focus:border-[#2563EB] focus:ring-[#2563EB]/20'
              }`}
            />
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                {error}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="task-desc-input"
              className="mb-1.5 block text-xs font-medium text-[#334155]"
            >
              Notes
            </label>
            <textarea
              id="task-desc-input"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  handleSubmit(e);
                }
              }}
              placeholder="Add context, acceptance criteria, or links..."
              className="w-full resize-none rounded-lg border border-[#D5DCE6] bg-white px-3 py-2 text-sm text-[#14181F] placeholder:text-[#64748B] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          {/* Column & Label row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-column-select"
                className="mb-1.5 block text-xs font-medium text-[#334155]"
              >
                Column
              </label>
              <div className="relative">
                <select
                  id="task-column-select"
                  value={columnId}
                  onChange={(e) => setColumnId(e.target.value as ColumnId)}
                  className="h-9 w-full cursor-pointer appearance-none rounded-lg border border-[#D5DCE6] bg-white pl-3 pr-8 text-sm text-[#14181F] transition-colors hover:border-[#BCC5D1] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                >
                  {COLUMNS.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.title}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="task-label-input"
                className="mb-1.5 block text-xs font-medium text-[#334155]"
              >
                Category
              </label>
              <input
                id="task-label-input"
                type="text"
                list="suggested-labels"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Engineering"
                maxLength={32}
                className="h-9 w-full rounded-lg border border-[#D5DCE6] bg-white px-3 text-sm text-[#14181F] placeholder:text-[#64748B] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              />
              <datalist id="suggested-labels">
                {SUGGESTED_LABELS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Priority selector */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-[#334155]">
              Priority
            </span>
            <div
              role="group"
              aria-label="Task priority"
              className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {PRIORITY_ORDER.map((p) => {
                const meta = PRIORITY_META[p];
                const active = priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    aria-pressed={active}
                    className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors ${
                      active
                        ? meta.activeButtonClass
                        : 'border-[#E2E6EC] bg-[#F8FAFC] text-[#475569] hover:border-[#CBD5E1] hover:text-[#14181F]'
                    }`}
                  >
                    <PriorityIcon priority={p} className="h-3.5 w-3.5" />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Due date */}
          <div>
            <label
              htmlFor="task-due-input"
              className="mb-1.5 block text-xs font-medium text-[#334155]"
            >
              Due date
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[160px]">
                <Calendar
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  id="task-due-input"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#D5DCE6] bg-white pl-9 pr-3 font-mono text-xs text-[#14181F] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {quickDates.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setDueDate(preset.value)}
                    className={`h-8 rounded-md px-2 text-xs font-medium transition-colors ${
                      dueDate === preset.value
                        ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'bg-[#F1F4F8] text-[#475569] hover:bg-[#E2E6EC]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                {dueDate && (
                  <button
                    type="button"
                    onClick={() => setDueDate('')}
                    className="h-8 rounded-md px-2 text-xs font-medium text-[#64748B] hover:bg-[#F1F4F8] hover:text-[#14181F]"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Actions footer */}
          <div className="flex items-center justify-between border-t border-[#E2E6EC] pt-4">
            {mode === 'edit' && task ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(task.id);
                  onClose();
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete task
              </button>
            ) : (
              <span className="text-xs text-[#64748B]">
                Press <kbd className="font-mono">Enter</kbd> to save
              </span>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg border border-[#D8DEE6] bg-white px-4 text-sm font-medium text-[#334155] transition-colors hover:bg-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8]"
              >
                {mode === 'edit' ? 'Save changes' : 'Create task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
