import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/dashboard/StatCard';
import { Table, TBody, TH, THead, TR, TD } from '@/components/ui/table';
import Link from 'next/link';
import { isActiveOverdue, isCompletedLate } from '@/lib/sla';
import { COMPLAINT_TYPE_LABEL } from '@/types/aduan';
import { formatDateID } from '@/lib/utils';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/brand/PageHeader';
import { Building2, Activity, AlertTriangle, CheckCircle2, Clock, ArrowLeft } from 'lucide-react';
import { StatusBadge, PriorityBadge } from '@/components/brand/StatusBadge';
import { EmptyState } from '@/components/brand/EmptyState';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function CabangPage({
  searchParams,
}: {
  searchParams: { code?: string };
}) {
  const session = await getServerSession(authOptions);
  const role = (session!.user as any).role as string;
  const userBranchId = (session!.user as any).branchId as string | null;

  const branches = await prisma.branch.findMany({ where: { isActive: true }, orderBy: { code: 'asc' } });

  let scopedBranchId: string | null = null;
  if (role === 'CABANG' || role === 'PETUGAS') {
    if (!userBranchId) redirect('/dashboard');
    scopedBranchId = userBranchId;
  } else {
    const code = (searchParams.code ?? '').toUpperCase();
    const found = branches.find((b) => b.code === code);
    scopedBranchId = found?.id ?? null;
  }

  const branch = scopedBranchId ? branches.find((b) => b.id === scopedBranchId) ?? null : null;

  if (!scopedBranchId) {
    // Aggregator stats per branch
    const since = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const all = await prisma.complaint.findMany({
      where: { receivedAt: { gte: since } },
      select: { branchId: true, status: true, slaHours: true, receivedAt: true, completedAt: true, priority: true },
    });
    const byBranch = new Map<string, any[]>();
    all.forEach((c) => {
      const arr = byBranch.get(c.branchId) ?? [];
      arr.push(c);
      byBranch.set(c.branchId, arr);
    });
    return (
      <>
        <PageHeader
          icon={<Building2 className="h-5 w-5" />}
          title="Cabang"
          description="Pilih cabang untuk melihat antrian aduan, performa SLA, dan rekap bulan berjalan."
        />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {branches.map((b) => {
            const arr = byBranch.get(b.id) ?? [];
            const aktif = arr.filter((c) => ['BARU', 'PROSES', 'DITUNDA'].includes(c.status)).length;
            const lewat = arr.filter((c) => isActiveOverdue(c)).length;
            return (
              <Link key={b.code} href={`/dashboard/cabang?code=${b.code}`} className="group">
                <Card className="transition-shadow hover:shadow-card">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-widest text-muted-foreground">{b.code}</p>
                        <p className="font-display text-lg font-semibold leading-tight">{b.name}</p>
                      </div>
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Building2 className="h-4 w-4" />
                      </span>
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      <div className="rounded-lg bg-sky-50 p-2.5 text-center">
                        <p className="text-[10px] uppercase tracking-wider text-sky-700">Total</p>
                        <p className="text-lg font-semibold text-sky-700">{arr.length}</p>
                      </div>
                      <div className="rounded-lg bg-amber-50 p-2.5 text-center">
                        <p className="text-[10px] uppercase tracking-wider text-amber-700">Aktif</p>
                        <p className="text-lg font-semibold text-amber-700">{aktif}</p>
                      </div>
                      <div className="rounded-lg bg-rose-50 p-2.5 text-center">
                        <p className="text-[10px] uppercase tracking-wider text-rose-700">Lewat SLA</p>
                        <p className="text-lg font-semibold text-rose-700">{lewat}</p>
                      </div>
                    </div>
                    <p className="mt-4 text-xs text-muted-foreground group-hover:text-primary">
                      Lihat detail →
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </>
    );
  }

  const since = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const list = await prisma.complaint.findMany({
    where: { branchId: scopedBranchId, receivedAt: { gte: since } },
    include: { branch: true },
    orderBy: { receivedAt: 'desc' },
    take: 50,
  });

  const aktif = list.filter((c) => ['BARU', 'PROSES', 'DITUNDA'].includes(c.status));
  const aktifLewat = list.filter((c) => isActiveOverdue(c));
  const selesai = list.filter((c) => c.status === 'SELESAI');
  const selesaiLate = list.filter((c) => isCompletedLate(c));

  const isAdmin = role === 'SUPER_ADMIN' || role === 'ADMIN_PUSAT';

  return (
    <>
      <PageHeader
        icon={<Building2 className="h-5 w-5" />}
        title={branch?.name ?? 'Cabang'}
        description={`Kode ${branch?.code} · Bulan berjalan`}
        actions={
          isAdmin && (
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/cabang"><ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Pilih Cabang Lain</Link>
            </Button>
          )
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total" value={list.length} icon={Activity} />
        <StatCard label="Aktif" value={aktif.length} icon={Clock} tone="warn" />
        <StatCard label="Selesai" value={selesai.length} icon={CheckCircle2} tone="success" hint={`${selesaiLate.length} terlambat`} />
        <StatCard label="Aktif Lewat SLA" value={aktifLewat.length} icon={AlertTriangle} tone="danger" />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Aduan Cabang</CardTitle>
          <CardDescription>{list.length} aduan ditampilkan dari bulan berjalan.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {list.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={<Building2 className="h-5 w-5" />} title="Belum ada aduan bulan ini" description="Aduan baru akan muncul setelah ada laporan dari pelanggan." />
            </div>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Tiket</TH>
                  <TH>Pelanggan</TH>
                  <TH>Jenis</TH>
                  <TH>Prioritas</TH>
                  <TH>Status</TH>
                  <TH>Masuk</TH>
                  <TH>SLA</TH>
                </TR>
              </THead>
              <TBody>
                {list.map((c) => (
                  <TR key={c.id}>
                    <TD className="font-mono text-xs font-medium">{c.ticketId}</TD>
                    <TD>
                      <div className="font-medium">{c.customerName}</div>
                      <div className="text-xs text-muted-foreground">{c.customerPhone}</div>
                    </TD>
                    <TD className="text-xs">{COMPLAINT_TYPE_LABEL[c.complaintType]}</TD>
                    <TD><PriorityBadge priority={c.priority} /></TD>
                    <TD><StatusBadge status={c.status} /></TD>
                    <TD className="whitespace-nowrap text-xs">{formatDateID(c.receivedAt)}</TD>
                    <TD className="text-xs">
                      {isActiveOverdue(c)
                        ? <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700 ring-1 ring-inset ring-rose-200">Lewat SLA</span>
                        : isCompletedLate(c)
                        ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700 ring-1 ring-inset ring-amber-200">Selesai Telat</span>
                        : <span className="text-muted-foreground">{c.slaHours}j</span>}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
