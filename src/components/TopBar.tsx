import { Plus } from 'lucide-react';
import { NavScope } from '../types/kanban';

interface TopBarProps {
  scope: NavScope;
  onScopeChange: (scope: NavScope) => void;
  onOpenShortcuts: () => void;
  onOpenNewTask: () => void;
}

export function TopBar({
  scope,
  onScopeChange,
  onOpenShortcuts,
  onOpenNewTask,
}: TopBarProps) {
  const navItems: { id: NavScope; label: string }[] = [
    { id: 'all', label: 'All Tasks' },
    { id: 'due_soon', label: 'Due Soon' },
    { id: 'high_priority', label: 'High Priority' },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-8 border-b border-[#E2E6EC] bg-white px-4 md:px-6">
      {/* Zone 1: Single text element wordmark */}
      <a
        href="#board"
        onClick={(e) => {
          e.preventDefault();
          onScopeChange('all');
        }}
        className="font-display text-lg font-bold tracking-[-0.025em] text-[#14181F] whitespace-nowrap shrink-0"
      >
        Cadence
      </a>

      {/* Zone 2: Clean single-line text nav links */}
      <nav
        aria-label="Board views"
        className="hidden items-center gap-6 text-sm font-medium md:flex"
      >
        {navItems.map((item) => {
          const active = scope === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onScopeChange(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'text-[#14181F]'
                  : 'text-[#64748B] hover:text-[#14181F]'
              }`}
            >
              {item.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[15px] h-[2px] bg-[#2563EB]"
                />
              )}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenShortcuts}
          className="py-1 text-[#64748B] whitespace-nowrap shrink-0 transition-colors hover:text-[#14181F]"
        >
          Shortcuts
        </button>
      </nav>

      {/* Zone 3: Single primary CTA */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenNewTask}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#1D4ED8] active:bg-[#1E40AF]"
        >
          <Plus className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
          <span>New Task</span>
        </button>
      </div>
    </header>
  );
}
