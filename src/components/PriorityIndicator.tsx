import { AlertCircle, SignalHigh, SignalLow, SignalMedium } from 'lucide-react';
import { PRIORITY_META, Priority } from '../types/kanban';

interface PriorityIndicatorProps {
  priority: Priority;
  className?: string;
}

export function PriorityIcon({
  priority,
  className = 'w-3.5 h-3.5 shrink-0',
}: {
  priority: Priority;
  className?: string;
}) {
  switch (priority) {
    case Priority.Urgent:
      return <AlertCircle className={className} strokeWidth={2.1} aria-hidden="true" />;
    case Priority.High:
      return <SignalHigh className={className} strokeWidth={2.2} aria-hidden="true" />;
    case Priority.Medium:
      return <SignalMedium className={className} strokeWidth={2.2} aria-hidden="true" />;
    case Priority.Low:
      return <SignalLow className={className} strokeWidth={2.2} aria-hidden="true" />;
  }
}

export function PriorityIndicator({ priority, className = '' }: PriorityIndicatorProps) {
  const meta = PRIORITY_META[priority];
  return (
    <span
      className={`inline-flex items-center gap-1 font-medium whitespace-nowrap ${meta.textClass} ${className}`}
    >
      <PriorityIcon priority={priority} />
      <span>{meta.label}</span>
    </span>
  );
}
