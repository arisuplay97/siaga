import { SidebarNav } from '@/components/dashboard/SidebarNav';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  return (
    <div className="flex min-h-screen bg-slate-50">
      <SidebarNav />
      <div className="flex-1 overflow-auto">
        <header className="flex items-center justify-between border-b bg-white px-6 py-3 md:hidden">
          <strong>SIAGA TIARA</strong>
          <span className="text-xs text-muted-foreground">{(session.user as any).role}</span>
        </header>
        <main className="container max-w-7xl space-y-5 px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
