import { SidebarNav } from '@/components/dashboard/SidebarNav';
import { Topbar } from '@/components/dashboard/Topbar';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  return (
    <div className="flex min-h-screen bg-background">
      <SidebarNav />
      <div className="flex min-h-screen flex-1 flex-col">
        <Topbar />
        <main className="flex-1">
          <div className="container max-w-[1400px] space-y-6 px-4 py-6 md:px-6 md:py-8 lg:px-8">
            {children}
          </div>
        </main>
        <footer className="border-t bg-card/40 px-4 py-4 text-center text-xs text-muted-foreground md:px-8">
          © {new Date().getFullYear()} PERUMDAM Tirta Ardhia Rinjani · Tim IT Sekretariat Perusahaan
        </footer>
      </div>
    </div>
  );
}
