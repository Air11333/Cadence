import {
  BoardFilters,
  BoardState,
  COLUMNS,
  ColumnId,
  DueStatus,
  PRIORITY_META,
  Priority,
  TaskDraft,
  TaskItem,
} from '../types/kanban';

export const STORAGE_KEY = 'cadence.kanban.board.v1';

const VALID_COLUMNS = new Set<string>(Object.values(ColumnId));
const VALID_PRIORITIES = new Set<string>(Object.values(Priority));
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Format a local Date object as YYYY-MM-DD */
export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Shift a YYYY-MM-DD date string by deltaDays */
export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateKey(dt);
}

/** Compute difference in whole calendar days: target - reference */
export function diffDays(targetKey: string, referenceKey: string): number {
  const [ty, tm, td] = targetKey.split('-').map(Number);
  const [ry, rm, rd] = referenceKey.split('-').map(Number);
  const targetUtc = Date.UTC(ty, tm - 1, td);
  const refUtc = Date.UTC(ry, rm - 1, rd);
  return Math.round((targetUtc - refUtc) / 86_400_000);
}

/** Validate a YYYY-MM-DD string */
export function isValidDateKey(value: string | null | undefined): value is string {
  if (!value || !DATE_KEY_PATTERN.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const check = new Date(y, m - 1, d);
  return (
    check.getFullYear() === y &&
    check.getMonth() === m - 1 &&
    check.getDate() === d
  );
}

export function getDueStatus(
  task: Pick<TaskItem, 'dueDate' | 'columnId'>,
  todayKey: string = toLocalDateKey(new Date()),
): DueStatus {
  if (!isValidDateKey(task.dueDate)) return 'none';
  if (task.columnId === ColumnId.Done) return 'completed';
  const delta = diffDays(task.dueDate, todayKey);
  if (delta < 0) return 'overdue';
  if (delta === 0) return 'today';
  if (delta <= 3) return 'soon';
  return 'upcoming';
}

export function formatDueDate(
  dueDate: string | null,
  columnId: ColumnId,
  todayKey: string = toLocalDateKey(new Date()),
): { text: string; status: DueStatus } {
  if (!isValidDateKey(dueDate)) {
    return { text: 'No due date', status: 'none' };
  }
  const status = getDueStatus({ dueDate, columnId }, todayKey);
  const delta = diffDays(dueDate, todayKey);
  const [y, m, d] = dueDate.split('-').map(Number);
  const [ty] = todayKey.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const shortDate = dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(y !== ty ? { year: 'numeric' } : {}),
  });

  if (columnId === ColumnId.Done) {
    return { text: `Due ${shortDate}`, status: 'completed' };
  }
  if (delta === 0) {
    return { text: 'Today', status: 'today' };
  }
  if (delta === 1) {
    return { text: 'Tomorrow', status: 'soon' };
  }
  if (delta === -1) {
    return { text: `Overdue · Yesterday`, status: 'overdue' };
  }
  if (delta < -1) {
    return { text: `Overdue · ${shortDate}`, status: 'overdue' };
  }
  return { text: shortDate, status };
}

/** Normalize order indices inside each column to 0..n-1 */
export function normalizeColumnOrders(tasks: TaskItem[]): TaskItem[] {
  const result: TaskItem[] = [];
  for (const col of COLUMNS) {
    const colTasks = tasks
      .filter((t) => t.columnId === col.id)
      .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
    colTasks.forEach((task, idx) => {
      result.push(task.order === idx ? task : { ...task, order: idx });
    });
  }
  return result;
}

export function getTasksByColumn(tasks: TaskItem[], columnId: ColumnId): TaskItem[] {
  return tasks
    .filter((t) => t.columnId === columnId)
    .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
}

export function validateTaskTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Task title is required.';
  if (trimmed.length > 140) return 'Keep task title under 140 characters.';
  return null;
}

export function createTask(
  state: BoardState,
  draft: TaskDraft,
  nowIso: string = new Date().toISOString(),
  customId?: string,
  position: 'top' | 'bottom' = 'bottom',
): { state: BoardState; task: TaskItem; error?: string } {
  const error = validateTaskTitle(draft.title);
  if (error) {
    return { state, task: null as unknown as TaskItem, error };
  }

  const normalizedTitle = draft.title.trim();
  const colTasks = getTasksByColumn(state.tasks, draft.columnId);
  const dueDate = isValidDateKey(draft.dueDate) ? draft.dueDate : null;
  const seq = state.nextSeq;
  const id = customId ?? `task-${seq}-${Math.random().toString(36).slice(2, 7)}`;

  const newTask: TaskItem = {
    id,
    key: `CAD-${seq}`,
    title: normalizedTitle,
    description: (draft.description ?? '').trim(),
    columnId: draft.columnId,
    priority: draft.priority,
    dueDate,
    label: (draft.label ?? '').trim(),
    order: position === 'top' ? -1 : colTasks.length,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const nextTasks = normalizeColumnOrders([...state.tasks, newTask]);
  const storedTask = nextTasks.find((t) => t.id === id) ?? newTask;

  return {
    state: {
      tasks: nextTasks,
      nextSeq: seq + 1,
    },
    task: storedTask,
  };
}

export function updateTask(
  state: BoardState,
  taskId: string,
  patch: Partial<Omit<TaskItem, 'id' | 'key' | 'createdAt'>>,
  nowIso: string = new Date().toISOString(),
): { state: BoardState; error?: string } {
  if (patch.title !== undefined) {
    const error = validateTaskTitle(patch.title);
    if (error) return { state, error };
  }

  const existing = state.tasks.find((t) => t.id === taskId);
  if (!existing) return { state };

  const targetColumn = patch.columnId ?? existing.columnId;
  const movingColumn = targetColumn !== existing.columnId;
  const nextOrder = movingColumn
    ? getTasksByColumn(state.tasks, targetColumn).length
    : patch.order ?? existing.order;

  const updated: TaskItem = {
    ...existing,
    ...patch,
    title: patch.title !== undefined ? patch.title.trim() : existing.title,
    description:
      patch.description !== undefined ? patch.description.trim() : existing.description,
    label: patch.label !== undefined ? patch.label.trim() : existing.label,
    dueDate:
      patch.dueDate !== undefined
        ? isValidDateKey(patch.dueDate)
          ? patch.dueDate
          : null
        : existing.dueDate,
    columnId: targetColumn,
    order: nextOrder,
    updatedAt: nowIso,
  };

  const nextTasks = normalizeColumnOrders(
    state.tasks.map((t) => (t.id === taskId ? updated : t)),
  );
  return {
    state: { ...state, tasks: nextTasks },
  };
}

export function deleteTask(state: BoardState, taskId: string): BoardState {
  const remaining = state.tasks.filter((t) => t.id !== taskId);
  if (remaining.length === state.tasks.length) return state;
  return {
    ...state,
    tasks: normalizeColumnOrders(remaining),
  };
}

/**
 * Move a task to a target column and optional index among the OTHER tasks in that column.
 * Guarantees exact insertion without duplicating or dropping IDs.
 */
export function moveTask(
  state: BoardState,
  taskId: string,
  targetColumnId: ColumnId,
  targetIndex?: number,
  nowIso: string = new Date().toISOString(),
): BoardState {
  const moving = state.tasks.find((t) => t.id === taskId);
  if (!moving) return state;

  const otherTasks = state.tasks.filter((t) => t.id !== taskId);
  const destinationList = getTasksByColumn(otherTasks, targetColumnId);
  const clampedIndex =
    targetIndex === undefined
      ? destinationList.length
      : Math.max(0, Math.min(targetIndex, destinationList.length));

  const movedTask: TaskItem = {
    ...moving,
    columnId: targetColumnId,
    updatedAt: nowIso,
  };

  const nextDestination = [
    ...destinationList.slice(0, clampedIndex),
    movedTask,
    ...destinationList.slice(clampedIndex),
  ].map((t, idx) => ({ ...t, order: idx }));

  const unaffected = otherTasks.filter((t) => t.columnId !== targetColumnId);
  return {
    ...state,
    tasks: normalizeColumnOrders([...unaffected, ...nextDestination]),
  };
}

export function stepTaskColumn(
  state: BoardState,
  taskId: string,
  direction: -1 | 1,
  nowIso: string = new Date().toISOString(),
): { state: BoardState; movedTo: ColumnId | null } {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return { state, movedTo: null };
  const idx = COLUMNS.findIndex((c) => c.id === task.columnId);
  const nextIdx = idx + direction;
  if (nextIdx < 0 || nextIdx >= COLUMNS.length) {
    return { state, movedTo: null };
  }
  const targetCol = COLUMNS[nextIdx].id;
  return {
    state: moveTask(state, taskId, targetCol, 0, nowIso),
    movedTo: targetCol,
  };
}

export function reorderTaskInColumn(
  state: BoardState,
  taskId: string,
  direction: -1 | 1,
  nowIso: string = new Date().toISOString(),
): BoardState {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return state;
  const colTasks = getTasksByColumn(state.tasks, task.columnId);
  const currentIdx = colTasks.findIndex((t) => t.id === taskId);
  const nextIdx = currentIdx + direction;
  if (nextIdx < 0 || nextIdx >= colTasks.length) return state;
  return moveTask(state, taskId, task.columnId, nextIdx, nowIso);
}

export function filterTasks(
  tasks: TaskItem[],
  filters: BoardFilters,
  todayKey: string = toLocalDateKey(new Date()),
): TaskItem[] {
  const query = filters.search.trim().toLowerCase();

  return tasks.filter((task) => {
    if (filters.scope === 'high_priority') {
      if (task.priority !== Priority.Urgent && task.priority !== Priority.High) {
        return false;
      }
    } else if (filters.scope === 'due_soon') {
      const status = getDueStatus(task, todayKey);
      if (status !== 'overdue' && status !== 'today' && status !== 'soon') {
        return false;
      }
    }

    if (filters.priority !== 'all' && task.priority !== filters.priority) {
      return false;
    }

    if (filters.due !== 'all') {
      const status = getDueStatus(task, todayKey);
      if (filters.due === 'overdue' && status !== 'overdue') return false;
      if (filters.due === 'today' && status !== 'today') return false;
      if (filters.due === 'none' && status !== 'none') return false;
      if (filters.due === 'week') {
        if (!isValidDateKey(task.dueDate) || task.columnId === ColumnId.Done) {
          return false;
        }
        const delta = diffDays(task.dueDate, todayKey);
        if (delta < 0 || delta > 7) return false;
      }
    }

    if (query) {
      const priorityLabel = PRIORITY_META[task.priority].label.toLowerCase();
      const colLabel =
        COLUMNS.find((c) => c.id === task.columnId)?.title.toLowerCase() ?? '';
      const haystack = [
        task.key,
        task.title,
        task.description,
        task.label,
        priorityLabel,
        colLabel,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

export function hasActiveFilters(filters: BoardFilters): boolean {
  return (
    filters.search.trim().length > 0 ||
    filters.priority !== 'all' ||
    filters.due !== 'all' ||
    filters.scope !== 'all'
  );
}

/** Roving keyboard focus helper across columns and within a column */
export function getAdjacentTaskId(
  visibleTasks: TaskItem[],
  currentTaskId: string,
  direction: 'up' | 'down' | 'left' | 'right',
): string | null {
  const current = visibleTasks.find((t) => t.id === currentTaskId);
  if (!current) return visibleTasks[0]?.id ?? null;

  const colTasks = getTasksByColumn(visibleTasks, current.columnId);
  const currentRow = colTasks.findIndex((t) => t.id === currentTaskId);

  if (direction === 'up') {
    return currentRow > 0 ? colTasks[currentRow - 1].id : currentTaskId;
  }
  if (direction === 'down') {
    return currentRow < colTasks.length - 1
      ? colTasks[currentRow + 1].id
      : currentTaskId;
  }

  const colIndex = COLUMNS.findIndex((c) => c.id === current.columnId);
  const step = direction === 'right' ? 1 : -1;
  for (let i = colIndex + step; i >= 0 && i < COLUMNS.length; i += step) {
    const candidateColTasks = getTasksByColumn(visibleTasks, COLUMNS[i].id);
    if (candidateColTasks.length > 0) {
      const targetRow = Math.min(currentRow, candidateColTasks.length - 1);
      return candidateColTasks[targetRow].id;
    }
  }
  return currentTaskId;
}

export function createSeedState(
  todayKey: string = toLocalDateKey(new Date()),
): BoardState {
  const baseTime = new Date(`${todayKey}T09:00:00Z`).getTime();
  const isoAt = (offsetMin: number) =>
    new Date(baseTime + offsetMin * 60_000).toISOString();

  const rawTasks: Omit<TaskItem, 'order'>[] = [
    // Backlog
    {
      id: 'seed-1',
      key: 'CAD-1',
      title: 'Draft Q1 onboarding checklist for new teammates',
      description:
        'Consolidate setup docs, repository permissions, and first-week pairing schedule into a single printable sheet.',
      columnId: ColumnId.Backlog,
      priority: Priority.Low,
      dueDate: addDaysToDateKey(todayKey, 9),
      label: 'Operations',
      createdAt: isoAt(1),
      updatedAt: isoAt(1),
    },
    {
      id: 'seed-2',
      key: 'CAD-2',
      title: 'Evaluate CSV export formatting for weekly reports',
      description:
        'Verify UTF-8 BOM compatibility in Excel and confirm date columns use ISO-8601.',
      columnId: ColumnId.Backlog,
      priority: Priority.Medium,
      dueDate: addDaysToDateKey(todayKey, 5),
      label: 'Product',
      createdAt: isoAt(2),
      updatedAt: isoAt(2),
    },
    {
      id: 'seed-3',
      key: 'CAD-3',
      title: 'Interview three power users about saved filter presets',
      description:
        'Gather feedback on whether custom filter shortcuts should live in the top toolbar or a command menu.',
      columnId: ColumnId.Backlog,
      priority: Priority.High,
      dueDate: null,
      label: 'Research',
      createdAt: isoAt(3),
      updatedAt: isoAt(3),
    },
    // Today
    {
      id: 'seed-4',
      key: 'CAD-4',
      title: 'Fix Safari drag preview clipping on long task titles',
      description:
        'Task cards wider than 300px clip their bottom border when dragged across columns in Safari 18.',
      columnId: ColumnId.Today,
      priority: Priority.Urgent,
      dueDate: addDaysToDateKey(todayKey, -1),
      label: 'Engineering',
      createdAt: isoAt(4),
      updatedAt: isoAt(4),
    },
    {
      id: 'seed-5',
      key: 'CAD-5',
      title: 'Finalize keyboard shortcut cheat-sheet layout',
      description:
        'Group global navigation, card focus movement, and quick priority keys cleanly for the ? modal.',
      columnId: ColumnId.Today,
      priority: Priority.High,
      dueDate: todayKey,
      label: 'Design',
      createdAt: isoAt(5),
      updatedAt: isoAt(5),
    },
    {
      id: 'seed-6',
      key: 'CAD-6',
      title: 'Write release notes for instant search filtering',
      description:
        'Highlight live matching across title, description, task key, and priority label with slash focus.',
      columnId: ColumnId.Today,
      priority: Priority.Medium,
      dueDate: addDaysToDateKey(todayKey, 1),
      label: 'Product',
      createdAt: isoAt(6),
      updatedAt: isoAt(6),
    },
    // In Progress
    {
      id: 'seed-7',
      key: 'CAD-7',
      title: 'Audit focus ring contrast across toolbar controls',
      description:
        'Ensure every button, column add control, and filter toggle passes WCAG AA contrast ratios.',
      columnId: ColumnId.InProgress,
      priority: Priority.High,
      dueDate: todayKey,
      label: 'Design',
      createdAt: isoAt(7),
      updatedAt: isoAt(7),
    },
    {
      id: 'seed-8',
      key: 'CAD-8',
      title: 'Resolve overdue date mismatch for UTC-8 timezones',
      description:
        'Switch date parsing from UTC ISO timestamps to local calendar keys so due today stays accurate.',
      columnId: ColumnId.InProgress,
      priority: Priority.Urgent,
      dueDate: addDaysToDateKey(todayKey, -2),
      label: 'Engineering',
      createdAt: isoAt(8),
      updatedAt: isoAt(8),
    },
    // Done
    {
      id: 'seed-9',
      key: 'CAD-9',
      title: 'Set up local board state persistence and undo history',
      description:
        'Validate serialized task payloads on boot and keep a bounded undo stack for fast recovery.',
      columnId: ColumnId.Done,
      priority: Priority.Medium,
      dueDate: addDaysToDateKey(todayKey, -1),
      label: 'Engineering',
      createdAt: isoAt(9),
      updatedAt: isoAt(9),
    },
    {
      id: 'seed-10',
      key: 'CAD-10',
      title: 'Publish priority label guidelines for team triage',
      description:
        'Standardize Urgent, High, Medium, and Low definitions so every sprint uses consistent labels.',
      columnId: ColumnId.Done,
      priority: Priority.Low,
      dueDate: addDaysToDateKey(todayKey, -3),
      label: 'Operations',
      createdAt: isoAt(10),
      updatedAt: isoAt(10),
    },
  ];

  const tasks = normalizeColumnOrders(
    rawTasks.map((t, i) => ({
      ...t,
      order: i,
    })),
  );

  return {
    tasks,
    nextSeq: 11,
  };
}

export function sanitizeBoardState(raw: unknown): BoardState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as { tasks?: unknown; nextSeq?: unknown };
  if (!Array.isArray(candidate.tasks)) return null;

  const validTasks: TaskItem[] = [];
  const seenIds = new Set<string>();

  for (const item of candidate.tasks) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<TaskItem>;
    if (
      typeof rec.id !== 'string' ||
      !rec.id.trim() ||
      seenIds.has(rec.id) ||
      typeof rec.title !== 'string' ||
      !rec.title.trim() ||
      typeof rec.columnId !== 'string' ||
      !VALID_COLUMNS.has(rec.columnId) ||
      typeof rec.priority !== 'string' ||
      !VALID_PRIORITIES.has(rec.priority)
    ) {
      continue;
    }

    seenIds.add(rec.id);
    const now = new Date().toISOString();
    validTasks.push({
      id: rec.id,
      key: typeof rec.key === 'string' && rec.key.trim() ? rec.key : `CAD-${validTasks.length + 1}`,
      title: rec.title.trim().slice(0, 140),
      description: typeof rec.description === 'string' ? rec.description : '',
      columnId: rec.columnId as ColumnId,
      priority: rec.priority as Priority,
      dueDate: isValidDateKey(rec.dueDate) ? rec.dueDate : null,
      label: typeof rec.label === 'string' ? rec.label.trim().slice(0, 32) : '',
      order: typeof rec.order === 'number' && Number.isFinite(rec.order) ? rec.order : validTasks.length,
      createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : now,
      updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : now,
    });
  }

  const maxSeqFromKeys = validTasks.reduce((max, t) => {
    const match = /^CAD-(\d+)$/.exec(t.key);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  const nextSeq =
    typeof candidate.nextSeq === 'number' &&
    Number.isInteger(candidate.nextSeq) &&
    candidate.nextSeq > maxSeqFromKeys
      ? candidate.nextSeq
      : maxSeqFromKeys + 1;

  return {
    tasks: normalizeColumnOrders(validTasks),
    nextSeq: Math.max(1, nextSeq),
  };
}

export function loadBoardState(
  storage: Pick<Storage, 'getItem'> | undefined = typeof window !== 'undefined'
    ? window.localStorage
    : undefined,
): BoardState {
  if (!storage) return createSeedState();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw);
    return sanitizeBoardState(parsed) ?? createSeedState();
  } catch {
    return createSeedState();
  }
}

export function saveBoardState(
  state: BoardState,
  storage: Pick<Storage, 'setItem'> | undefined = typeof window !== 'undefined'
    ? window.localStorage
    : undefined,
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function getBoardCounts(
  tasks: TaskItem[],
  todayKey: string = toLocalDateKey(new Date()),
) {
  let overdue = 0;
  let dueToday = 0;
  let urgent = 0;
  const byColumn: Record<ColumnId, number> = {
    [ColumnId.Backlog]: 0,
    [ColumnId.Today]: 0,
    [ColumnId.InProgress]: 0,
    [ColumnId.Done]: 0,
  };

  for (const task of tasks) {
    byColumn[task.columnId] += 1;
    const status = getDueStatus(task, todayKey);
    if (status === 'overdue') overdue += 1;
    if (status === 'today') dueToday += 1;
    if (task.priority === Priority.Urgent && task.columnId !== ColumnId.Done) {
      urgent += 1;
    }
  }

  return {
    total: tasks.length,
    overdue,
    dueToday,
    urgent,
    byColumn,
  };
}
