import { X } from 'lucide-react';
import { Fragment, useEffect } from 'react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutItem {
  keys: string[];
  separator: '+' | '/';
  label: string;
}

const SHORTCUT_GROUPS: { title: string; items: ShortcutItem[] }[] = [
  {
    title: 'Global',
    items: [
      { keys: ['C', 'N'], separator: '/', label: 'Create a new task' },
      { keys: ['/'], separator: '+', label: 'Focus instant search' },
      { keys: ['Ctrl', 'Z'], separator: '+', label: 'Undo last change' },
      { keys: ['?'], separator: '+', label: 'Toggle this shortcuts sheet' },
      { keys: ['Esc'], separator: '+', label: 'Close dialog or clear search' },
    ],
  },
  {
    title: 'Board navigation',
    items: [
      { keys: ['← / →', 'H / L'], separator: '/', label: 'Move focus between columns' },
      { keys: ['↑ / ↓', 'K / J'], separator: '/', label: 'Move focus between tasks' },
      { keys: ['Enter', 'E'], separator: '/', label: 'Open focused task to edit' },
    ],
  },
  {
    title: 'Task actions (when focused)',
    items: [
      { keys: ['Shift', '←/→'], separator: '+', label: 'Move task left or right (or [ / ])' },
      { keys: ['Shift', '↑/↓'], separator: '+', label: 'Reorder task within column' },
      { keys: ['1–4'], separator: '+', label: 'Set priority: Urgent / High / Med / Low' },
      { keys: ['D'], separator: '+', label: 'Mark task Done (or return to Today)' },
      { keys: ['Delete'], separator: '+', label: 'Delete task (with Undo)' },
    ],
  },
];

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0F172A]/40 p-4 pt-16 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-xl border border-[#DCE2EA] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.16)]">
        <div className="flex items-center justify-between border-b border-[#E2E6EC] px-5 py-3.5">
          <h2
            id="shortcuts-modal-title"
            className="font-display text-base font-semibold text-[#14181F]"
          >
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F1F4F8] hover:text-[#14181F]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="divide-y divide-[#EEF1F5] px-5 py-2">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="py-3.5">
              <h3 className="mb-2.5 text-xs font-semibold text-[#475569]">
                {group.title}
              </h3>
              <ul className="space-y-2.5">
                {group.items.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center justify-between gap-4 text-sm text-[#1E293B]"
                  >
                    <span>{item.label}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {item.keys.map((key, idx) => (
                        <Fragment key={key}>
                          {idx > 0 && (
                            <span
                              aria-hidden="true"
                              className="text-[11px] text-[#94A3B8]"
                            >
                              {item.separator}
                            </span>
                          )}
                          <kbd className="rounded border border-[#D5DCE6] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#334155]">
                            {key}
                          </kbd>
                        </Fragment>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex justify-end border-t border-[#E2E6EC] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
