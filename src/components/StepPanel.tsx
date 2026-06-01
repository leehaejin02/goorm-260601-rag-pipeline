import { ChevronDown, ChevronUp } from 'lucide-react';
import type { PipelineStep } from '@/types/rag';
import { cn } from '@/lib/utils';

interface StepPanelProps {
  stepId: PipelineStep;
  stepNumber: number;
  title: string;
  subtitle?: string;
  expanded: boolean;
  active: boolean;
  completed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export function StepPanel({
  stepId,
  stepNumber,
  title,
  subtitle,
  expanded,
  active,
  completed,
  onToggle,
  children,
}: StepPanelProps) {
  return (
    <section
      id={`step-${stepId}`}
      className={cn(
        'rounded-lg border bg-card transition-shadow',
        active && 'border-primary shadow-sm ring-1 ring-primary/20',
        completed && !active && 'border-primary/30'
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 p-4 text-left"
      >
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
              active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
            )}
          >
            {stepNumber}
          </span>
          <div>
            <h3 className="font-semibold">{title}</h3>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </button>
      {expanded && <div className="border-t px-4 pb-4 pt-3">{children}</div>}
    </section>
  );
}
