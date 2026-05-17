'use client';
import { Bell, Search } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { useSession } from 'next-auth/react';
import { MobileSidebarController } from './SidebarNav';
import { Logo } from '@/components/brand/Logo';

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN_PUSAT: 'Admin Pusat',
  CABANG: 'Cabang',
  PETUGAS: 'Petugas',
  DIREKSI: 'Direksi',
};

export function Topbar() {
  const { data } = useSession();
  const role = (data?.user as any)?.role as string | undefined;
  const branchCode = (data?.user as any)?.branchCode as string | undefined;
  return (
    <header className="topbar-glass">
      <div className="flex items-center gap-3 px-4 py-3 md:px-6 lg:px-8">
        <div className="md:hidden">
          <MobileSidebarController />
        </div>
        <div className="md:hidden">
          <Logo showText={false} size={32} />
        </div>

        <div className="hidden md:block">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">PERUMDAM Tirta Ardhia Rinjani</p>
          <p className="text-sm font-medium">Sistem Informasi Aduan Gangguan Air · Lombok Tengah</p>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              placeholder="Cari tiket, pelanggan…"
              className="h-9 w-72 rounded-lg border bg-background pl-8 pr-3 text-sm ring-focus"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const q = (e.target as HTMLInputElement).value.trim();
                  if (q) window.location.href = `/dashboard/aduan?q=${encodeURIComponent(q)}`;
                }
              }}
            />
          </div>
          <button
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border bg-card text-muted-foreground hover:text-foreground"
            aria-label="Notifikasi"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose-500" />
          </button>
          <div className="flex items-center gap-2 rounded-lg border bg-card px-2 py-1.5">
            <Avatar name={data?.user?.name} size={28} />
            <div className="hidden text-right md:block">
              <p className="text-xs font-medium leading-tight">{data?.user?.name ?? '-'}</p>
              <p className="text-[10px] text-muted-foreground">
                {ROLE_LABEL[role ?? ''] ?? role}{branchCode ? ` · ${branchCode}` : ''}
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
