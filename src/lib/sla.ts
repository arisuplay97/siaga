import { Priority, ComplaintStatus } from '@prisma/client';

export const SLA_HOURS_BY_PRIORITY: Record<Priority, number> = {
  RENDAH: 24,
  SEDANG: 8,
  TINGGI: 4,
  DARURAT: 2,
};

export function slaHoursForPriority(p: Priority): number {
  return SLA_HOURS_BY_PRIORITY[p];
}

export function dueAt(receivedAt: Date, slaHours: number): Date {
  return new Date(receivedAt.getTime() + slaHours * 3_600_000);
}

/** Overdue while still active (BARU/PROSES/DITUNDA). */
export function isActiveOverdue(c: {
  receivedAt: Date;
  slaHours: number;
  status: ComplaintStatus;
}): boolean {
  if (c.status === 'SELESAI' || c.status === 'BATAL') return false;
  return Date.now() > dueAt(c.receivedAt, c.slaHours).getTime();
}

/** Completed but past due. */
export function isCompletedLate(c: {
  receivedAt: Date;
  slaHours: number;
  status: ComplaintStatus;
  completedAt: Date | null;
}): boolean {
  if (c.status !== 'SELESAI' || !c.completedAt) return false;
  return c.completedAt.getTime() > dueAt(c.receivedAt, c.slaHours).getTime();
}

export function formatHoursDuration(ms: number): string {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  if (h <= 0) return `${m} menit`;
  return `${h} jam ${m} menit`;
}
