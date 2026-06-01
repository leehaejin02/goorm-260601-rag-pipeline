import {
  ArrowRight,
  Bot,
  Database,
  FileText,
  Layers,
  Search,
  Sparkles,
} from 'lucide-react';
import type { PipelineStep } from '@/types/rag';
import { PIPELINE_STEPS } from '@/types/rag';
import { cn } from '@/lib/utils';

const STEP_ICONS = {
  collect: FileText,
  chunk: Layers,
  embed: Sparkles,
  store: Database,
  retrieve: Search,
  generate: Bot,
} as const;

interface PipelineFlowProps {
  activeStep: PipelineStep;
  completedThrough: PipelineStep | null;
}

function stepIndex(step: PipelineStep): number {
  return PIPELINE_STEPS.findIndex((s) => s.id === step);
}

function isCompleted(step: PipelineStep, completedThrough: PipelineStep | null): boolean {
  if (!completedThrough) return false;
  return stepIndex(step) <= stepIndex(completedThrough);
}

export function PipelineFlow({ activeStep, completedThrough }: PipelineFlowProps) {
  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="flex min-w-[720px] items-center justify-between gap-1">
        {PIPELINE_STEPS.map((step, i) => {
          const Icon = STEP_ICONS[step.id as keyof typeof STEP_ICONS];
          const active = activeStep === step.id;
          const done = isCompleted(step.id, completedThrough);

          return (
            <div key={step.id} className="flex flex-1 items-center">
              <div className="flex flex-col items-center gap-1.5 flex-1">
                <div
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors',
                    active && 'border-primary bg-primary text-primary-foreground shadow-md',
                    !active && done && 'border-primary/60 bg-primary/10 text-primary',
                    !active && !done && 'border-muted bg-muted text-muted-foreground'
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span
                  className={cn(
                    'text-xs font-medium text-center',
                    active ? 'text-primary' : done ? 'text-foreground' : 'text-muted-foreground'
                  )}
                >
                  {step.label}
                </span>
              </div>
              {i < PIPELINE_STEPS.length - 1 && (
                <ArrowRight
                  className={cn(
                    'mx-1 h-4 w-4 shrink-0',
                    done ? 'text-primary' : 'text-muted-foreground/40'
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
