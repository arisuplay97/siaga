'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Inbox,
  Building2,
  Image as ImageIcon,
  Crown,
  LogOut,
  Megaphone,
  Users,
  Menu,
  X,
} from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/brand/Logo';
import { Avatar } from '@/components/ui/avatar';
import { useState } from 'react';

const ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS', 'DIREKSI'] as const },
  { href: '/dashboard/aduan', label: 'Aduan', icon: Inbox, roles: ['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS'] as const },
  { href: '/dashboard/cabang', label: 'Cabang', icon: Building2, roles: ['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS'] as const },
  { href: '/dashboard/dokumentasi', label: 'Dokumentasi', icon: ImageIcon, roles: ['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS'] as const },
  { href: '/dashboard/pengumuman', label: 'Pengumuman', icon: Megaphone, roles: ['SUPER_ADMIN', 'ADMIN_PUSAT'] as const },
  { href: '/dashboard/users', label: 'Pengguna', icon: Users, roles: ['SUPER_ADMIN', 'ADMIN_PUSAT'] as const },
  { href: '/dashboard/direksi', label: 'Executive', icon: Crown, roles: ['SUPER_ADMIN', 'ADMIN_PUSAT', 'DIREKSI'] as const },
];

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN_PUSAT: 'Admin Pusat',
  CABANG: 'Kepala Cabang',
  PETUGAS: 'Petugas Lapangan',
  DIREKSI: 'Direksi',
};

function NavList({ role, onNavigate }: { role?: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex-1 space-y-1 px-3">
      {ITEMS.filter((i) => !role || i.roles.includes(role as any)).map((i) => {
        const active = pathname === i.href || (i.href !== '/dashboard' && pathname.startsWith(i.href));
        const Icon = i.icon;
        return (
          <Link
            key={i.href}
            href={i.href}
            onClick={onNavigate}
            className={cn('nav-link', active && 'nav-link-active')}
          >
            <Icon className={cn('h-4 w-4', active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground')} />
            <span>{i.label}</span>
            {active ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarFooter() {
  const { data } = useSession();
  const role = (data?.user as any)?.role as string | undefined;
  return (
    <div className="border-t p-3">
      <div className="flex items-center gap-3 rounded-lg p-2">
        <Avatar name={data?.user?.name} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{data?.user?.name ?? '—'}</p>
          <p className="truncate text-[11px] text-muted-foreground">{ROLE_LABEL[role ?? ''] ?? role ?? '-'}</p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="mt-2 w-full"
        onClick={() => signOut({ callbackUrl: '/login' })}
      >
        <LogOut className="mr-2 h-4 w-4" /> Keluar
      </Button>
    </div>
  );
}

export function SidebarNav() {
  const { data } = useSession();
  const role = (data?.user as any)?.role as string | undefined;
  return (
    <aside className="hidden h-screen w-64 shrink-0 flex-col border-r bg-card md:flex">
      <div className="flex items-center gap-2 px-5 py-4">
        <Logo />
      </div>
      <NavList role={role} />
      <SidebarFooter />
    </aside>
  );
}

export function MobileNavTrigger({ onOpen }: { onOpen: () => void }) {
  return (
    <Button variant="ghost" size="icon" onClick={onOpen} aria-label="Buka menu" className="md:hidden">
      <Menu className="h-5 w-5" />
    </Button>
  );
}

export function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = useSession();
  const role = (data?.user as any)?.role as string | undefined;
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute left-0 top-0 flex h-full w-72 flex-col border-r bg-card shadow-xl animate-rise">
        <div className="flex items-center justify-between px-4 py-3">
          <Logo />
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Tutup menu">
            <X className="h-5 w-5" />
          </Button>
        </div>
        <NavList role={role} onNavigate={onClose} />
        <SidebarFooter />
      </div>
    </div>
  );
}

export function MobileSidebarController() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <MobileNavTrigger onOpen={() => setOpen(true)} />
      <MobileSidebar open={open} onClose={() => setOpen(false)} />
    </>
  );
}
