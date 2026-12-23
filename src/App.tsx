import { RotateCcw, X } from 'lucide-react';
import {
  DragEvent,
  KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BoardOverviewBanner } from './components/BoardOverviewBanner';
import { KanbanColumn } from './components/KanbanColumn';
import { ShortcutsModal } from './components/ShortcutsModal';
import { TaskModal } from './components/TaskModal';
import { Toolbar } from './components/Toolbar';
import { TopBar } from './components/TopBar';
import {
  BoardFilters,
  BoardState,
  COLUMNS,
  ColumnId,
  DueFilter,
  NavScope,
  PRIORITY_META,
  Priority,
  TaskDraft,
  TaskItem,
} from './types/kanban';
import {
  createTask,
  deleteTask,
  filterTasks,
  getAdjacentTaskId,
  getBoardCounts,
  getTasksByColumn,
  hasActiveFilters,
  loadBoardState,
  moveTask,
  reorderTaskInColumn,
  saveBoardState,
  stepTaskColumn,
  toLocalDateKey,
  updateTask,
} from './utils/boardLogic';

interface ToastState {
  id: number;
  message: string;
  canUndo: boolean;
}

const DEFAULT_FILTERS: BoardFilters = {
  search: '',
  priority: 'all',
  due: 'all',
  scope: 'all',
};

const MAX_UNDO_HISTORY = 30;

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export default function App() {
  const [board, setBoard] = useState<BoardState>(() => loadBoardState());
  const [history, setHistory] = useState<BoardState[]>([]);
  const [filters, setFilters] = useState<BoardFilters>(DEFAULT_FILTERS);
  const [todayKey] = useState<string>(() => toLocalDateKey(new Date()));

  // UI & focus states
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(() => {
    const firstToday = getTasksByColumn(board.tasks, ColumnId.Today)[0];
    return firstToday?.id ?? board.tasks[0]?.id ?? null;
  });
  const [mobileColumnId, setMobileColumnId] = useState<ColumnId>(ColumnId.Today);
  const [quickAddColumnId, setQuickAddColumnId] = useState<ColumnId | null>(null);
  const [taskModal, setTaskModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    columnId: ColumnId;
    taskId: string | null;
  }>({
    open: false,
    mode: 'create',
    columnId: ColumnId.Today,
    taskId: null,
  });
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Drag-and-drop state
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [activeColumnDropId, setActiveColumnDropId] = useState<ColumnId | null>(null);
  const [dropIndicator, setDropIndicator] = useState<{
    taskId: string;
    position: 'before' | 'after';
  } | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const pendingFocusIdRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Persist board state on changes
  useEffect(() => {
    saveBoardState(board);
  }, [board]);

  // Clear toast timeout on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string, canUndo = false) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, canUndo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const commitBoardChange = useCallback(
    (nextState: BoardState, message?: string, enableUndo = true) => {
      setHistory((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), board]);
      setBoard(nextState);
      if (message) showToast(message, enableUndo);
    },
    [board, showToast],
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setBoard(previous);
      showToast('Change undone', false);
      return prev.slice(0, -1);
    });
  }, [showToast]);

  const focusTaskElement = useCallback((taskId: string) => {
    setFocusedTaskId(taskId);
    pendingFocusIdRef.current = taskId;
    requestAnimationFrame(() => {
      const targetId = pendingFocusIdRef.current;
      if (!targetId) return;
      const el =
        cardRefs.current.get(targetId) ??
        document.querySelector<HTMLElement>(`[data-task-id="${targetId}"]`);
      if (el) {
        el.focus({ preventScroll: false });
        pendingFocusIdRef.current = null;
      }
    });
  }, []);

  useEffect(() => {
    const targetId = pendingFocusIdRef.current;
    if (!targetId) return;
    const el =
      cardRefs.current.get(targetId) ??
      document.querySelector<HTMLElement>(`[data-task-id="${targetId}"]`);
    if (el) {
      el.focus({ preventScroll: false });
      pendingFocusIdRef.current = null;
    }
  }, [board]);

  const registerCardRef = useCallback((taskId: string, node: HTMLElement | null) => {
    if (node) {
      cardRefs.current.set(taskId, node);
    } else {
      cardRefs.current.delete(taskId);
    }
  }, []);

  // Derived data
  const visibleTasks = useMemo(
    () => filterTasks(board.tasks, filters, todayKey),
    [board.tasks, filters, todayKey],
  );
  const filtering = hasActiveFilters(filters);
  const allCounts = useMemo(
    () => getBoardCounts(board.tasks, todayKey),
    [board.tasks, todayKey],
  );
  const editingTask = useMemo(
    () =>
      taskModal.taskId
        ? board.tasks.find((t) => t.id === taskModal.taskId) ?? null
        : null,
    [board.tasks, taskModal.taskId],
  );

  // Task CRUD handlers
  const handleCreateTask = useCallback(
    (draft: TaskDraft, position: 'top' | 'bottom' = 'top'): boolean => {
      const result = createTask(board, draft, new Date().toISOString(), undefined, position);
      if (result.error) return false;
      commitBoardChange(
        result.state,
        `Added ${result.task.key} to ${
          COLUMNS.find((c) => c.id === draft.columnId)?.title ?? 'board'
        }`,
      );
      setMobileColumnId(draft.columnId);
      setFocusedTaskId(result.task.id);
      return true;
    },
    [board, commitBoardChange],
  );

  const handleSaveEdit = useCallback(
    (taskId: string, draft: TaskDraft): boolean => {
      const result = updateTask(board, taskId, draft);
      if (result.error) return false;
      const target = result.state.tasks.find((t) => t.id === taskId);
      commitBoardChange(result.state, target ? `Updated ${target.key}` : 'Task updated');
      setMobileColumnId(draft.columnId);
      setFocusedTaskId(taskId);
      return true;
    },
    [board, commitBoardChange],
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      const target = board.tasks.find((t) => t.id === taskId);
      if (!target) return;
      const fallbackId = getAdjacentTaskId(visibleTasks, taskId, 'down');
      const next = deleteTask(board, taskId);
      commitBoardChange(next, `Deleted ${target.key}`);
      if (fallbackId && fallbackId !== taskId) {
        focusTaskElement(fallbackId);
      } else {
        setFocusedTaskId(null);
      }
    },
    [board, visibleTasks, commitBoardChange, focusTaskElement],
  );

  const handleStepColumn = useCallback(
    (taskId: string, direction: -1 | 1) => {
      const target = board.tasks.find((t) => t.id === taskId);
      if (!target) return;
      const { state: next, movedTo } = stepTaskColumn(board, taskId, direction);
      if (!movedTo) return;
      const colName = COLUMNS.find((c) => c.id === movedTo)?.title ?? movedTo;
      commitBoardChange(next, `Moved ${target.key} to ${colName}`);
      setMobileColumnId(movedTo);
      focusTaskElement(taskId);
    },
    [board, commitBoardChange, focusTaskElement],
  );

  const handleToggleDone = useCallback(
    (task: TaskItem) => {
      const targetCol = task.columnId === ColumnId.Done ? ColumnId.Today : ColumnId.Done;
      const next = moveTask(board, task.id, targetCol, 0);
      const colTitle = COLUMNS.find((c) => c.id === targetCol)?.title ?? targetCol;
      commitBoardChange(next, `Moved ${task.key} to ${colTitle}`);
      focusTaskElement(task.id);
    },
    [board, commitBoardChange, focusTaskElement],
  );

  const handleSetPriority = useCallback(
    (task: TaskItem, priority: Priority) => {
      if (task.priority === priority) return;
      const result = updateTask(board, task.id, { priority });
      if (result.error) return;
      commitBoardChange(
        result.state,
        `${task.key} set to ${PRIORITY_META[priority].label} priority`,
      );
      focusTaskElement(task.id);
    },
    [board, commitBoardChange, focusTaskElement],
  );

  // Open modals helpers
  const openNewTaskModal = useCallback((columnId: ColumnId = ColumnId.Today) => {
    setShortcutsOpen(false);
    setQuickAddColumnId(null);
    setTaskModal({ open: true, mode: 'create', columnId, taskId: null });
  }, []);

  const openEditTaskModal = useCallback((taskId: string) => {
    const task = board.tasks.find((t) => t.id === taskId);
    if (!task) return;
    setShortcutsOpen(false);
    setQuickAddColumnId(null);
    setTaskModal({ open: true, mode: 'edit', columnId: task.columnId, taskId });
  }, [board.tasks]);

  // Card keyboard handler
  const handleCardKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLElement>, task: TaskItem) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      // Move card between columns: Shift+ArrowLeft/Right or [ / ]
      if ((e.shiftKey && e.key === 'ArrowRight') || e.key === ']') {
        e.preventDefault();
        handleStepColumn(task.id, 1);
        return;
      }
      if ((e.shiftKey && e.key === 'ArrowLeft') || e.key === '[') {
        e.preventDefault();
        handleStepColumn(task.id, -1);
        return;
      }

      // Reorder card within column: Shift+ArrowUp/Down
      if (e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        const dir: -1 | 1 = e.key === 'ArrowUp' ? -1 : 1;
        const next = reorderTaskInColumn(board, task.id, dir);
        if (next !== board) {
          commitBoardChange(next, `Reordered ${task.key}`);
          focusTaskElement(task.id);
        }
        return;
      }

      // Focus navigation: arrows or hjkl
      const lower = e.key.toLowerCase();
      if (e.key === 'ArrowDown' || lower === 'j') {
        e.preventDefault();
        const nextId = getAdjacentTaskId(visibleTasks, task.id, 'down');
        if (nextId) focusTaskElement(nextId);
        return;
      }
      if (e.key === 'ArrowUp' || lower === 'k') {
        e.preventDefault();
        const nextId = getAdjacentTaskId(visibleTasks, task.id, 'up');
        if (nextId) focusTaskElement(nextId);
        return;
      }
      if (e.key === 'ArrowRight' || lower === 'l') {
        e.preventDefault();
        const nextId = getAdjacentTaskId(visibleTasks, task.id, 'right');
        if (nextId) focusTaskElement(nextId);
        return;
      }
      if (e.key === 'ArrowLeft' || lower === 'h') {
        e.preventDefault();
        const nextId = getAdjacentTaskId(visibleTasks, task.id, 'left');
        if (nextId) focusTaskElement(nextId);
        return;
      }

      // Open editor
      if (e.key === 'Enter' || lower === 'e') {
        e.preventDefault();
        openEditTaskModal(task.id);
        return;
      }

      // Quick priority 1-4
      if (e.key === '1') {
        e.preventDefault();
        handleSetPriority(task, Priority.Urgent);
        return;
      }
      if (e.key === '2') {
        e.preventDefault();
        handleSetPriority(task, Priority.High);
        return;
      }
      if (e.key === '3') {
        e.preventDefault();
        handleSetPriority(task, Priority.Medium);
        return;
      }
      if (e.key === '4') {
        e.preventDefault();
        handleSetPriority(task, Priority.Low);
        return;
      }

      // Quick Done toggle
      if (lower === 'd') {
        e.preventDefault();
        handleToggleDone(task);
        return;
      }

      // Delete with Undo
      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        handleDeleteTask(task.id);
      }
    },
    [
      board,
      visibleTasks,
      commitBoardChange,
      focusTaskElement,
      handleStepColumn,
      handleSetPriority,
      handleToggleDone,
      handleDeleteTask,
      openEditTaskModal,
    ],
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      // Undo works globally when not inside a text field
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!isTypingTarget(e.target) && !taskModal.open) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }

      if (e.defaultPrevented) return;
      if (taskModal.open || shortcutsOpen) return;
      if (isTypingTarget(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key;
      if (key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }
      if (key.toLowerCase() === 'c' || key.toLowerCase() === 'n') {
        e.preventDefault();
        openNewTaskModal(mobileColumnId);
        return;
      }
      if (key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }
      if (key === 'Escape') {
        if (quickAddColumnId) {
          setQuickAddColumnId(null);
        } else if (hasActiveFilters(filters)) {
          setFilters(DEFAULT_FILTERS);
        }
        return;
      }
      // If user presses navigation keys when no card is focused, focus the first visible card
      if (
        !e.shiftKey &&
        (key === 'ArrowDown' ||
          key === 'ArrowUp' ||
          key === 'ArrowLeft' ||
          key === 'ArrowRight' ||
          key === 'j' ||
          key === 'k') &&
        document.activeElement === document.body
      ) {
        const firstTask = visibleTasks[0];
        if (firstTask) {
          e.preventDefault();
          focusTaskElement(firstTask.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    taskModal.open,
    shortcutsOpen,
    quickAddColumnId,
    filters,
    mobileColumnId,
    visibleTasks,
    handleUndo,
    openNewTaskModal,
    focusTaskElement,
  ]);

  // Drag-and-drop handlers
  const resetDragState = useCallback(() => {
    setDraggingTaskId(null);
    setActiveColumnDropId(null);
    setDropIndicator(null);
  }, []);

  const handleDragStart = useCallback((e: DragEvent<HTMLElement>, task: TaskItem) => {
    setDraggingTaskId(task.id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task.id);
  }, []);

  const handleCardDragOver = useCallback(
    (e: DragEvent<HTMLElement>, targetTask: TaskItem) => {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'move';
      const sourceId = draggingTaskId || e.dataTransfer.getData('text/plain');
      if (sourceId === targetTask.id) {
        setDropIndicator(null);
        setActiveColumnDropId(targetTask.columnId);
        return;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      const position: 'before' | 'after' =
        e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
      setActiveColumnDropId(targetTask.columnId);
      setDropIndicator((cur) =>
        cur && cur.taskId === targetTask.id && cur.position === position
          ? cur
          : { taskId: targetTask.id, position },
      );
    },
    [draggingTaskId],
  );

  const handleCardDrop = useCallback(
    (e: DragEvent<HTMLElement>, targetTask: TaskItem) => {
      e.preventDefault();
      e.stopPropagation();
      const sourceId = draggingTaskId || e.dataTransfer.getData('text/plain');
      const position =
        dropIndicator?.taskId === targetTask.id ? dropIndicator.position : 'after';
      resetDragState();

      if (!sourceId || sourceId === targetTask.id) return;
      const sourceTask = board.tasks.find((t) => t.id === sourceId);
      if (!sourceTask) return;

      const destOthers = getTasksByColumn(
        board.tasks.filter((t) => t.id !== sourceId),
        targetTask.columnId,
      );
      const targetIndexInDest = destOthers.findIndex((t) => t.id === targetTask.id);
      const insertIndex =
        targetIndexInDest === -1
          ? destOthers.length
          : position === 'before'
            ? targetIndexInDest
            : targetIndexInDest + 1;

      const next = moveTask(board, sourceId, targetTask.columnId, insertIndex);
      const movedAcross = sourceTask.columnId !== targetTask.columnId;
      const colName =
        COLUMNS.find((c) => c.id === targetTask.columnId)?.title ?? targetTask.columnId;
      commitBoardChange(
        next,
        movedAcross
          ? `Moved ${sourceTask.key} to ${colName}`
          : `Reordered ${sourceTask.key}`,
      );
      setFocusedTaskId(sourceId);
    },
    [board, draggingTaskId, dropIndicator, resetDragState, commitBoardChange],
  );

  const handleColumnDragOver = useCallback(
    (e: DragEvent<HTMLElement>, columnId: ColumnId) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setActiveColumnDropId(columnId);
      setDropIndicator(null);
    },
    [],
  );

  const handleColumnDragLeave = useCallback(
    (e: DragEvent<HTMLElement>, columnId: ColumnId) => {
      const nextTarget = e.relatedTarget as Node | null;
      if (nextTarget && e.currentTarget.contains(nextTarget)) return;
      setActiveColumnDropId((cur) => (cur === columnId ? null : cur));
    },
    [],
  );

  const handleColumnDrop = useCallback(
    (e: DragEvent<HTMLElement>, columnId: ColumnId) => {
      e.preventDefault();
      const sourceId = draggingTaskId || e.dataTransfer.getData('text/plain');
      resetDragState();
      if (!sourceId) return;

      const sourceTask = board.tasks.find((t) => t.id === sourceId);
      if (!sourceTask) return;
      const next = moveTask(board, sourceId, columnId);
      const colName = COLUMNS.find((c) => c.id === columnId)?.title ?? columnId;
      commitBoardChange(
        next,
        sourceTask.columnId === columnId
          ? `Moved ${sourceTask.key} to bottom of ${colName}`
          : `Moved ${sourceTask.key} to ${colName}`,
      );
      setFocusedTaskId(sourceId);
    },
    [board, draggingTaskId, resetDragState, commitBoardChange],
  );

  // Filter update helpers
  const handleScopeChange = useCallback((scope: NavScope) => {
    setFilters((cur) => ({ ...cur, scope }));
  }, []);

  const handleSearchChange = useCallback((search: string) => {
    setFilters((cur) => ({ ...cur, search }));
  }, []);

  const handlePriorityChange = useCallback((priority: Priority | 'all') => {
    setFilters((cur) => ({ ...cur, priority }));
  }, []);

  const handleDueChange = useCallback((due: DueFilter) => {
    setFilters((cur) => ({ ...cur, due }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F6F8] text-[#14181F]">
      <TopBar
        scope={filters.scope}
        onScopeChange={handleScopeChange}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenNewTask={() => openNewTaskModal(mobileColumnId)}
      />

      <BoardOverviewBanner
        tasks={board.tasks}
        todayKey={todayKey}
        activePriorityFilter={filters.priority}
        onFilterByPriority={handlePriorityChange}
        onShowOverdue={() =>
          handleDueChange(filters.due === 'overdue' ? 'all' : 'overdue')
        }
      />

      <Toolbar
        filters={filters}
        totalTasks={allCounts.total}
        visibleCount={visibleTasks.length}
        searchInputRef={searchInputRef}
        onSearchChange={handleSearchChange}
        onPriorityChange={handlePriorityChange}
        onDueChange={handleDueChange}
        onResetFilters={handleResetFilters}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      {/* Mobile column switcher tabs (< md) */}
      <div
        role="tablist"
        aria-label="Board columns"
        className="flex border-b border-[#E2E6EC] bg-white px-2 md:hidden"
      >
        {COLUMNS.map((col) => {
          const active = mobileColumnId === col.id;
          const count = getTasksByColumn(visibleTasks, col.id).length;
          return (
            <button
              key={col.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobileColumnId(col.id)}
              className={`relative flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                active ? 'text-[#14181F]' : 'text-[#64748B]'
              }`}
            >
              <span>{col.title}</span>
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                {count}
              </span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-1 bottom-0 h-[2px] bg-[#2563EB]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Kanban Board */}
      <main id="board" className="studio-canvas flex-1 p-4 md:p-6">
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 md:items-stretch lg:grid-cols-4 lg:gap-5">
          {COLUMNS.map((column, colIdx) => {
            const colVisibleTasks = getTasksByColumn(visibleTasks, column.id);
            const totalInCol = allCounts.byColumn[column.id];
            const hiddenOnMobile = mobileColumnId !== column.id;
            return (
              <div
                key={column.id}
                className={`${hiddenOnMobile ? 'hidden md:flex' : 'flex'} flex-col`}
              >
                <KanbanColumn
                  column={column}
                  columnIndex={colIdx}
                  totalColumns={COLUMNS.length}
                  tasks={colVisibleTasks}
                  totalInColumn={totalInCol}
                  totalBoardTasks={allCounts.total}
                  isFiltering={filtering}
                  todayKey={todayKey}
                  focusedTaskId={focusedTaskId}
                  draggingTaskId={draggingTaskId}
                  isColumnDropActive={
                    activeColumnDropId === column.id && dropIndicator === null
                  }
                  dropIndicator={dropIndicator}
                  quickAddOpen={quickAddColumnId === column.id}
                  onToggleQuickAdd={(colId, open) =>
                    setQuickAddColumnId(open ? colId : null)
                  }
                  onQuickCreate={(draft) => handleCreateTask(draft, 'bottom')}
                  onClearFilters={handleResetFilters}
                  onFocusTask={setFocusedTaskId}
                  onOpenTask={openEditTaskModal}
                  onStepColumn={handleStepColumn}
                  onCardKeyDown={handleCardKeyDown}
                  onDragStart={handleDragStart}
                  onCardDragOver={handleCardDragOver}
                  onCardDrop={handleCardDrop}
                  onColumnDragOver={handleColumnDragOver}
                  onColumnDragLeave={handleColumnDragLeave}
                  onColumnDrop={handleColumnDrop}
                  onDragEnd={resetDragState}
                  registerCardRef={registerCardRef}
                />
              </div>
            );
          })}
        </div>
      </main>

      {/* Modals */}
      <TaskModal
        mode={taskModal.mode}
        isOpen={taskModal.open}
        initialColumnId={taskModal.columnId}
        task={editingTask}
        todayKey={todayKey}
        onClose={() => setTaskModal((cur) => ({ ...cur, open: false }))}
        onSaveCreate={(draft) => handleCreateTask(draft, 'top')}
        onSaveEdit={handleSaveEdit}
        onDelete={handleDeleteTask}
      />

      <ShortcutsModal
        isOpen={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      {/* Undo toast + live region */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4"
      >
        {toast && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-[#14181F] px-4 py-2.5 text-sm text-white shadow-[0_8px_24px_rgba(15,23,42,0.24)]">
            <span>{toast.message}</span>
            {toast.canUndo && history.length > 0 && (
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium text-[#93C5FD] transition-colors hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Undo
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[#94A3B8] hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
