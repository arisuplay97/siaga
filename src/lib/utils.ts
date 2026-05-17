import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateID(d: Date | string | null | undefined) {
  if (!d) return '-';
  const dt = typeof d === 'string' ? new Date(d) : d;
  return dt.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatDateOnlyID(d: Date | string | null | undefined) {
  if (!d) return '-';
  const dt = typeof d === 'string' ? new Date(d) : d;
  return dt.toLocaleDateString('id-ID', { dateStyle: 'long' });
}
