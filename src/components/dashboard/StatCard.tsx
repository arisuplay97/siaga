import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'default',
  className,
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon?: LucideIcon;
  tone?: 'default' | 'warn' | 'danger' | 'success' | 'info';
  className?: string;
}) {
  const toneRing =
    tone === 'warn' ? 'ring-amber-200 bg-amber-50 text-amber-600'
    : tone === 'danger' ? 'ring-rose-200 bg-rose-50 text-rose-600'
    : tone === 'success' ? 'ring-emerald-200 bg-emerald-50 text-emerald-600'
    : tone === 'info' ? 'ring-sky-200 bg-sky-50 text-sky-600'
    : 'ring-primary/20 bg-primary/5 text-primary';

  const toneNumber =
    tone === 'warn' ? 'text-amber-600'
    : tone === 'danger' ? 'text-rose-600'
    : tone === 'success' ? 'text-emerald-600'
    : tone === 'info' ? 'text-sky-600'
    : 'text-foreground';

  return (
    <div className={cn('siaga-card p-4 transition-shadow hover:shadow-card', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="stat-label">{label}</p>
          <p className={cn('stat-value', toneNumber)}>{value}</p>
          {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        {Icon ? (
          <span className={cn('flex h-9 w-9 items-center justify-center rounded-lg ring-1 ring-inset', toneRing)}>
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
      </div>
    </div>
  );
}
