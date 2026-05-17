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
} from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';

export function SidebarNav() {
  const pathname = usePathname();
  const { data } = useSession();
  const role = (data?.user as any)?.role as string | undefined;

  const items = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS', 'DIREKSI'] },
    { href: '/dashboard/aduan', label: 'Aduan', icon: Inbox, roles: ['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS'] },
    { href: '/dashboard/cabang', label: 'Cabang', icon: Building2, roles: ['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS'] },
    { href: '/dashboard/dokumentasi', label: 'Dokumentasi', icon: ImageIcon, roles: ['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS'] },
    { href: '/dashboard/direksi', label: 'Direksi', icon: Crown, roles: ['SUPER_ADMIN', 'ADMIN_PUSAT', 'DIREKSI'] },
  ];

  return (
    <aside className="hidden h-screen w-64 shrink-0 border-r bg-white md:flex md:flex-col">
      <div className="px-5 py-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-siaga">SIAGA TIARA</p>
        <p className="mt-1 text-sm text-muted-foreground">Tirta Ardhia Rinjani · Loteng</p>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {items
          .filter((i) => !role || i.roles.includes(role))
          .map((i) => {
            const active = pathname === i.href || (i.href !== '/dashboard' && pathname.startsWith(i.href));
            const Icon = i.icon;
            return (
              <Link
                key={i.href}
                href={i.href}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  active ? 'bg-primary text-primary-foreground' : 'text-slate-600 hover:bg-slate-100',
                )}
              >
                <Icon className="h-4 w-4" />
                {i.label}
              </Link>
            );
          })}
      </nav>
      <div className="border-t p-4 text-sm">
        <p className="font-medium">{data?.user?.name ?? '—'}</p>
        <p className="text-xs text-muted-foreground">{role ?? '-'}</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3 w-full"
          onClick={() => signOut({ callbackUrl: '/login' })}
        >
          <LogOut className="mr-2 h-4 w-4" /> Keluar
        </Button>
      </div>
    </aside>
  );
}
