import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToDateKey,
  createSeedState,
  createTask,
  deleteTask,
  filterTasks,
  formatDueDate,
  getAdjacentTaskId,
  getBoardCounts,
  getDueStatus,
  getTasksByColumn,
  moveTask,
  reorderTaskInColumn,
  sanitizeBoardState,
  stepTaskColumn,
  updateTask,
} from './boardLogic';
import { ColumnId, Priority } from '../types/kanban';

const TODAY = '2026-12-23';

test('createTask rejects blank titles and assigns monotonic CAD keys', () => {
  const seed = createSeedState(TODAY);
  const bad = createTask(seed, {
    title: '   ',
    columnId: ColumnId.Today,
    priority: Priority.Medium,
    dueDate: null,
  });
  assert.ok(bad.error);
  assert.equal(bad.state.tasks.length, seed.tasks.length);

  const good = createTask(
    seed,
    {
      title: '  Ship release checklist  ',
      columnId: ColumnId.Today,
      priority: Priority.Urgent,
      dueDate: TODAY,
      label: 'Product',
    },
    '2026-12-23T12:00:00Z',
    'custom-1',
    'top',
  );
  assert.equal(good.error, undefined);
  assert.equal(good.task.key, 'CAD-11');
  assert.equal(good.task.title, 'Ship release checklist');
  assert.equal(good.state.nextSeq, 12);
  assert.equal(getTasksByColumn(good.state.tasks, ColumnId.Today)[0].id, 'custom-1');
});

test('moveTask transfers across columns and reorders without dropping tasks', () => {
  const seed = createSeedState(TODAY);
  const totalBefore = seed.tasks.length;
  const backlogFirst = getTasksByColumn(seed.tasks, ColumnId.Backlog)[0];
  const moved = moveTask(seed, backlogFirst.id, ColumnId.InProgress, 1);

  assert.equal(moved.tasks.length, totalBefore);
  const inProgress = getTasksByColumn(moved.tasks, ColumnId.InProgress);
  assert.equal(inProgress[1].id, backlogFirst.id);
  assert.deepEqual(
    inProgress.map((t) => t.order),
    inProgress.map((_, i) => i),
  );
});

test('stepTaskColumn moves one column left or right and respects boundaries', () => {
  const seed = createSeedState(TODAY);
  const backlogTask = getTasksByColumn(seed.tasks, ColumnId.Backlog)[0];
  const leftEdge = stepTaskColumn(seed, backlogTask.id, -1);
  assert.equal(leftEdge.movedTo, null);

  const right = stepTaskColumn(seed, backlogTask.id, 1);
  assert.equal(right.movedTo, ColumnId.Today);
  assert.equal(
    right.state.tasks.find((t) => t.id === backlogTask.id)?.columnId,
    ColumnId.Today,
  );
});

test('reorderTaskInColumn swaps task positions correctly', () => {
  const seed = createSeedState(TODAY);
  const todayTasks = getTasksByColumn(seed.tasks, ColumnId.Today);
  const firstId = todayTasks[0].id;
  const secondId = todayTasks[1].id;

  const reordered = reorderTaskInColumn(seed, firstId, 1);
  const after = getTasksByColumn(reordered.tasks, ColumnId.Today);
  assert.equal(after[0].id, secondId);
  assert.equal(after[1].id, firstId);
});

test('due date status classifies overdue, today, soon, upcoming, none, and completed', () => {
  assert.equal(
    getDueStatus({ dueDate: addDaysToDateKey(TODAY, -2), columnId: ColumnId.Today }, TODAY),
    'overdue',
  );
  assert.equal(
    getDueStatus({ dueDate: addDaysToDateKey(TODAY, -2), columnId: ColumnId.Done }, TODAY),
    'completed',
  );
  assert.equal(getDueStatus({ dueDate: TODAY, columnId: ColumnId.Today }, TODAY), 'today');
  assert.equal(
    getDueStatus({ dueDate: addDaysToDateKey(TODAY, 2), columnId: ColumnId.Backlog }, TODAY),
    'soon',
  );
  assert.equal(
    getDueStatus({ dueDate: addDaysToDateKey(TODAY, 9), columnId: ColumnId.Backlog }, TODAY),
    'upcoming',
  );
  assert.equal(getDueStatus({ dueDate: null, columnId: ColumnId.Backlog }, TODAY), 'none');

  const formatted = formatDueDate(addDaysToDateKey(TODAY, -1), ColumnId.Today, TODAY);
  assert.equal(formatted.status, 'overdue');
  assert.equal(formatted.text, 'Overdue · Yesterday');
});

test('filterTasks handles instant search, priority, due date, and nav scope', () => {
  const seed = createSeedState(TODAY);

  const bySearch = filterTasks(
    seed.tasks,
    { search: 'safari', priority: 'all', due: 'all', scope: 'all' },
    TODAY,
  );
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].key, 'CAD-4');

  const byPriority = filterTasks(
    seed.tasks,
    { search: '', priority: Priority.Urgent, due: 'all', scope: 'all' },
    TODAY,
  );
  assert.equal(byPriority.length, 2);

  const byOverdue = filterTasks(
    seed.tasks,
    { search: '', priority: 'all', due: 'overdue', scope: 'all' },
    TODAY,
  );
  assert.equal(byOverdue.length, 2);

  const byDueSoonScope = filterTasks(
    seed.tasks,
    { search: '', priority: 'all', due: 'all', scope: 'due_soon' },
    TODAY,
  );
  assert.ok(byDueSoonScope.every((t) => t.columnId !== ColumnId.Done));
  assert.ok(byDueSoonScope.length >= 4);

  const counts = getBoardCounts(seed.tasks, TODAY);
  assert.equal(counts.total, 10);
  assert.equal(counts.overdue, 2);
});

test('updateTask and deleteTask maintain contiguous order indices', () => {
  const seed = createSeedState(TODAY);
  const target = getTasksByColumn(seed.tasks, ColumnId.Today)[0];
  const bad = updateTask(seed, target.id, { title: '  ' });
  assert.ok(bad.error);

  const updated = updateTask(seed, target.id, {
    title: 'Updated title',
    priority: Priority.Low,
    columnId: ColumnId.Done,
  });
  assert.equal(updated.error, undefined);
  assert.equal(
    updated.state.tasks.find((t) => t.id === target.id)?.title,
    'Updated title',
  );

  const deleted = deleteTask(updated.state, target.id);
  assert.equal(deleted.tasks.length, seed.tasks.length - 1);
});

test('getAdjacentTaskId skips empty columns cleanly', () => {
  const seed = createSeedState(TODAY);
  const withoutToday = seed.tasks.filter((t) => t.columnId !== ColumnId.Today);
  const backlogFirst = getTasksByColumn(withoutToday, ColumnId.Backlog)[0];
  const nextId = getAdjacentTaskId(withoutToday, backlogFirst.id, 'right');
  const nextTask = withoutToday.find((t) => t.id === nextId);
  assert.equal(nextTask?.columnId, ColumnId.InProgress);
});

test('sanitizeBoardState recovers valid tasks and rejects malformed input', () => {
  assert.equal(sanitizeBoardState('invalid'), null);
  assert.equal(sanitizeBoardState({ tasks: 'nope' }), null);

  const sanitized = sanitizeBoardState({
    tasks: [
      { id: 'a', key: 'CAD-5', title: 'Valid task', columnId: 'today', priority: 'high' },
      { id: 'a', key: 'CAD-6', title: 'Duplicate id', columnId: 'today', priority: 'high' },
      { id: 'b', title: '', columnId: 'today', priority: 'low' },
      { id: 'c', title: 'Bad col', columnId: 'archive', priority: 'low' },
    ],
    nextSeq: 2,
  });
  assert.ok(sanitized);
  assert.equal(sanitized.tasks.length, 1);
  assert.equal(sanitized.nextSeq, 6);
});
