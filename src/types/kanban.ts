export enum ColumnId {
  Backlog = 'backlog',
  Today = 'today',
  InProgress = 'in_progress',
  Done = 'done',
}

export enum Priority {
  Urgent = 'urgent',
  High = 'high',
  Medium = 'medium',
  Low = 'low',
}

export type DueFilter = 'all' | 'overdue' | 'today' | 'week' | 'none';
export type NavScope = 'all' | 'due_soon' | 'high_priority';

export interface ColumnMeta {
  id: ColumnId;
  title: string;
  description: string;
}

export interface TaskItem {
  id: string;
  key: string; // e.g., CAD-12
  title: string;
  description: string;
  columnId: ColumnId;
  priority: Priority;
  dueDate: string | null; // YYYY-MM-DD in local calendar
  label: string; // Optional concise category label
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface BoardState {
  tasks: TaskItem[];
  nextSeq: number;
}

export interface TaskDraft {
  title: string;
  description?: string;
  columnId: ColumnId;
  priority: Priority;
  dueDate: string | null;
  label?: string;
}

export interface BoardFilters {
  search: string;
  priority: Priority | 'all';
  due: DueFilter;
  scope: NavScope;
}

export type DueStatus = 'overdue' | 'today' | 'soon' | 'upcoming' | 'none' | 'completed';

export interface PriorityMeta {
  id: Priority;
  label: string;
  shortcut: string;
  textClass: string;
  swatchClass: string;
  activeButtonClass: string;
}

export const COLUMNS: ColumnMeta[] = [
  {
    id: ColumnId.Backlog,
    title: 'Backlog',
    description: 'Queued work ready to prioritize',
  },
  {
    id: ColumnId.Today,
    title: 'Today',
    description: 'Committed focus for today',
  },
  {
    id: ColumnId.InProgress,
    title: 'In Progress',
    description: 'Actively being worked on',
  },
  {
    id: ColumnId.Done,
    title: 'Done',
    description: 'Completed and verified tasks',
  },
];

export const PRIORITY_ORDER: Priority[] = [
  Priority.Urgent,
  Priority.High,
  Priority.Medium,
  Priority.Low,
];

export const PRIORITY_META: Record<Priority, PriorityMeta> = {
  [Priority.Urgent]: {
    id: Priority.Urgent,
    label: 'Urgent',
    shortcut: '1',
    textClass: 'text-[#B91C1C]',
    swatchClass: 'bg-[#DC2626]',
    activeButtonClass: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
  },
  [Priority.High]: {
    id: Priority.High,
    label: 'High',
    shortcut: '2',
    textClass: 'text-[#B45309]',
    swatchClass: 'bg-[#D97706]',
    activeButtonClass: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
  },
  [Priority.Medium]: {
    id: Priority.Medium,
    label: 'Medium',
    shortcut: '3',
    textClass: 'text-[#1D4ED8]',
    swatchClass: 'bg-[#2563EB]',
    activeButtonClass: 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]',
  },
  [Priority.Low]: {
    id: Priority.Low,
    label: 'Low',
    shortcut: '4',
    textClass: 'text-[#475569]',
    swatchClass: 'bg-[#64748B]',
    activeButtonClass: 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]',
  },
};

export const SUGGESTED_LABELS = [
  'Product',
  'Engineering',
  'Design',
  'Operations',
  'Research',
];
