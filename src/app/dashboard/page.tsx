import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { buildRingkasan } from '@/lib/insight';
import { StatCard } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendChart } from '@/components/charts/TrendChart';
import { PerCabangChart } from '@/components/charts/PerCabangChart';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { COMPLAINT_TYPE_LABEL } from '@/types/aduan';
import { formatDateID } from '@/lib/utils';
import { PageHeader } from '@/components/brand/PageHeader';
import { StatusBadge, PriorityBadge } from '@/components/brand/StatusBadge';
import { EmptyState } from '@/components/brand/EmptyState';
import { LayoutDashboard, Inbox, Activity, AlertTriangle, CheckCircle2, Clock, Building2, Droplets } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role as string;
  const branchId = (session?.user as any)?.branchId as string | null;
  const scopeBranch = role === 'CABANG' || role === 'PETUGAS' ? branchId : null;

  const r = await buildRingkasan({ branchId: scopeBranch });

  const where = scopeBranch ? { branchId: scopeBranch } : {};
  const [aduanTerbaru, fokus, selesai] = await Promise.all([
    prisma.complaint.findMany({
      where,
      include: { branch: true },
      orderBy: { receivedAt: 'desc' },
      take: 6,
    }),
    prisma.complaint.findMany({
      where: { ...where, status: { in: ['BARU', 'PROSES', 'DITUNDA'] } },
      include: { branch: true },
      orderBy: [{ priority: 'desc' }, { receivedAt: 'asc' }],
      take: 6,
    }),
    prisma.complaint.findMany({
      where: { ...where, status: 'SELESAI' },
      include: { branch: true },
      orderBy: { completedAt: 'desc' },
      take: 6,
    }),
  ]);

  return (
    <>
      <PageHeader
        icon={<LayoutDashboard className="h-5 w-5" />}
        title="Dashboard"
        description={`Ringkasan layanan SIAGA TIARA · ${scopeBranch ? 'Cabang Anda' : 'Semua Cabang'}.`}
        actions={
          <Button asChild size="sm">
            <Link href="/dashboard/aduan">Lihat Aduan</Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Aduan Hari Ini" value={r.totals.aduanHariIni} icon={Inbox} tone="info" />
        <StatCard label="Aduan Bulan Ini" value={r.totals.aduanBulanIni} icon={Activity} />
        <StatCard label="Aduan Aktif" value={r.totals.aktif} icon={Clock} tone="warn" hint={`${r.totals.ditunda} ditunda`} />
        <StatCard label="Aduan Selesai" value={r.totals.selesai} icon={CheckCircle2} tone="success" hint={`${r.efektivitas.persenSelesai}% efektif`} />
        <StatCard label="Aktif Lewat SLA" value={r.totals.aktifLewatSla} icon={AlertTriangle} tone="danger" />
        <StatCard label="Selesai Telat SLA" value={r.totals.selesaiTerlambatSla} icon={AlertTriangle} tone="danger" hint={`${r.efektivitas.persenSlaTepat}% tepat waktu`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Tren Aduan 7 Hari</CardTitle>
            <CardDescription>Volume aduan masuk dalam seminggu terakhir.</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart data={r.trend7Hari} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Aduan per Cabang</CardTitle>
            <CardDescription>Total vs aktif (bulan berjalan).</CardDescription>
          </CardHeader>
          <CardContent>
            <PerCabangChart data={r.perCabang.slice(0, 8)} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Building2 className="h-4 w-4 text-primary" /> Cabang Perlu Perhatian</CardTitle>
            <CardDescription>Skor gabungan SLA, aktif, ditunda, prioritas tinggi.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {r.cabangPerluPerhatian.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-5 w-5" />}
                title="Semua cabang aman"
                description="Tidak ada cabang yang masuk indikator perlu perhatian saat ini."
              />
            ) : (
              r.cabangPerluPerhatian.map((c) => (
                <div key={c.branchCode} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c.branchName}</p>
                    <p className="truncate text-xs text-muted-foreground">{c.alasan}</p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
                    Skor {c.score}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Droplets className="h-4 w-4 text-primary" /> Gangguan Dominan</CardTitle>
            <CardDescription>Top 5 jenis aduan bulan berjalan.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {r.gangguanDominan.length === 0 ? (
              <EmptyState icon={<Droplets className="h-5 w-5" />} title="Belum ada data" description="Aduan akan muncul di sini ketika ada laporan masuk." />
            ) : (
              r.gangguanDominan.map((g) => {
                const pct = r.totals.totalAduan ? Math.round((g.jumlah / r.totals.totalAduan) * 100) : 0;
                return (
                  <div key={g.jenis} className="rounded-lg border p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span>{COMPLAINT_TYPE_LABEL[g.jenis as keyof typeof COMPLAINT_TYPE_LABEL] ?? g.jenis}</span>
                      <span className="text-xs text-muted-foreground">{g.jumlah} · {pct}%</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      <ComplaintTableCard title="Aduan Terbaru" rows={aduanTerbaru} />
      <ComplaintTableCard title="Fokus Penanganan" rows={fokus} />
      <ComplaintTableCard title="Aduan Selesai" rows={selesai} />
    </>
  );
}

function ComplaintTableCard({ title, rows }: { title: string; rows: any[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{title}</CardTitle>
        <Button asChild size="sm" variant="ghost">
          <Link href="/dashboard/aduan">Lihat semua →</Link>
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={<Inbox className="h-5 w-5" />} title="Belum ada data" description="Aduan akan muncul di sini bila terdaftar." />
          </div>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Tiket</TH>
                <TH>Cabang</TH>
                <TH>Pelanggan</TH>
                <TH>Jenis</TH>
                <TH>Prioritas</TH>
                <TH>Status</TH>
                <TH>Masuk</TH>
              </TR>
            </THead>
            <TBody>
              {rows.map((c) => (
                <TR key={c.id}>
                  <TD className="font-mono text-xs font-medium">{c.ticketId}</TD>
                  <TD className="text-xs">{c.branch?.code}</TD>
                  <TD>
                    <div className="font-medium">{c.customerName}</div>
                    <div className="text-xs text-muted-foreground">{c.customerPhone}</div>
                  </TD>
                  <TD className="text-xs">{COMPLAINT_TYPE_LABEL[c.complaintType as keyof typeof COMPLAINT_TYPE_LABEL]}</TD>
                  <TD><PriorityBadge priority={c.priority} /></TD>
                  <TD><StatusBadge status={c.status} /></TD>
                  <TD className="whitespace-nowrap text-xs text-muted-foreground">{formatDateID(c.receivedAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
