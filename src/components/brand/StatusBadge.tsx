import type { ComplaintStatus, Priority } from '@prisma/client';
import { cn } from '@/lib/utils';

const STATUS_STYLE: Record<ComplaintStatus, { label: string; cls: string; dot: string }> = {
  BARU:    { label: 'Baru',     cls: 'bg-sky-50 text-sky-700 ring-sky-200',         dot: 'bg-sky-500' },
  PROSES:  { label: 'Diproses', cls: 'bg-amber-50 text-amber-700 ring-amber-200',   dot: 'bg-amber-500' },
  SELESAI: { label: 'Selesai',  cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500' },
  DITUNDA: { label: 'Ditunda',  cls: 'bg-slate-50 text-slate-700 ring-slate-200',   dot: 'bg-slate-400' },
  BATAL:   { label: 'Batal',    cls: 'bg-rose-50 text-rose-700 ring-rose-200',      dot: 'bg-rose-500' },
};

const PRIORITY_STYLE: Record<Priority, { label: string; cls: string; dot: string }> = {
  RENDAH:  { label: 'Rendah',  cls: 'bg-slate-50 text-slate-700 ring-slate-200',   dot: 'bg-slate-400' },
  SEDANG:  { label: 'Sedang',  cls: 'bg-sky-50 text-sky-700 ring-sky-200',         dot: 'bg-sky-500' },
  TINGGI:  { label: 'Tinggi',  cls: 'bg-amber-50 text-amber-700 ring-amber-200',   dot: 'bg-amber-500' },
  DARURAT: { label: 'Darurat', cls: 'bg-rose-50 text-rose-700 ring-rose-200',      dot: 'bg-rose-500' },
};

export function StatusBadge({ status, className }: { status: ComplaintStatus; className?: string }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', s.cls, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} />
      {s.label}
    </span>
  );
}

export function PriorityBadge({ priority, className }: { priority: Priority; className?: string }) {
  const s = PRIORITY_STYLE[priority];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', s.cls, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} />
      {s.label}
    </span>
  );
}
