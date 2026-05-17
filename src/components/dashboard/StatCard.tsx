import { cn } from '@/lib/utils';

export function StatCard({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string;
  value: number | string;
  hint?: string;
  tone?: 'default' | 'warn' | 'danger' | 'success';
}) {
  const toneClass =
    tone === 'warn' ? 'text-amber-600'
    : tone === 'danger' ? 'text-red-600'
    : tone === 'success' ? 'text-emerald-600'
    : 'text-slate-800';
  return (
    <div className="siaga-card p-4">
      <div className="stat-label">{label}</div>
      <div className={cn('stat-value mt-1', toneClass)}>{value}</div>
      {hint ? <div className="mt-1 text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  );
}
