'use client';
import * as React from 'react';
import { cn } from '@/lib/utils';
import { CheckCircle2, AlertTriangle, Info, X, XCircle } from 'lucide-react';

type Toast = {
  id: number;
  title?: string;
  description?: string;
  variant?: 'default' | 'success' | 'error' | 'warn' | 'info';
  duration?: number;
};

type ToastCtx = {
  toast: (t: Omit<Toast, 'id'>) => void;
};

const ToastContext = React.createContext<ToastCtx | null>(null);

export function useToast(): ToastCtx {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    return {
      toast: (t) => {
        if (typeof window !== 'undefined') {
          // eslint-disable-next-line no-console
          console.warn('[toast]', t);
        }
      },
    };
  }
  return ctx;
}

const ICONS = {
  default: <Info className="h-4 w-4" />,
  success: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
  error: <XCircle className="h-4 w-4 text-rose-500" />,
  warn: <AlertTriangle className="h-4 w-4 text-amber-500" />,
  info: <Info className="h-4 w-4 text-sky-500" />,
} as const;

export function Toaster({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);
  const idRef = React.useRef(0);

  const toast = React.useCallback((t: Omit<Toast, 'id'>) => {
    const id = ++idRef.current;
    const full: Toast = { duration: 4000, variant: 'default', ...t, id };
    setToasts((prev) => [...prev, full]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, full.duration);
  }, []);

  const dismiss = (id: number) => setToasts((prev) => prev.filter((x) => x.id !== id));

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-card p-3 shadow-card animate-rise',
            )}
            role="status"
          >
            <div className="mt-0.5">{ICONS[t.variant ?? 'default']}</div>
            <div className="flex-1 text-sm">
              {t.title ? <p className="font-medium leading-tight">{t.title}</p> : null}
              {t.description ? (
                <p className="mt-0.5 text-muted-foreground">{t.description}</p>
              ) : null}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Tutup notifikasi"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
