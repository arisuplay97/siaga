import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { buildRingkasan } from '@/lib/insight';
import { StatCard } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendChart } from '@/components/charts/TrendChart';
import { PerCabangChart } from '@/components/charts/PerCabangChart';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { COMPLAINT_TYPE_LABEL, PRIORITY_LABEL, STATUS_LABEL } from '@/types/aduan';
import { formatDateID } from '@/lib/utils';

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
      take: 8,
    }),
    prisma.complaint.findMany({
      where: { ...where, status: { in: ['BARU', 'PROSES', 'DITUNDA'] } },
      include: { branch: true },
      orderBy: [{ priority: 'desc' }, { receivedAt: 'asc' }],
      take: 8,
    }),
    prisma.complaint.findMany({
      where: { ...where, status: 'SELESAI' },
      include: { branch: true },
      orderBy: { completedAt: 'desc' },
      take: 8,
    }),
  ]);

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Ringkasan layanan SIAGA TIARA · {scopeBranch ? 'Cabang Anda' : 'Semua Cabang'}.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Aduan Hari Ini" value={r.totals.aduanHariIni} />
        <StatCard label="Aduan Bulan Ini" value={r.totals.aduanBulanIni} />
        <StatCard label="Aduan Aktif" value={r.totals.aktif} tone="warn" />
        <StatCard label="Aduan Selesai" value={r.totals.selesai} tone="success" />
        <StatCard label="Aktif Lewat SLA" value={r.totals.aktifLewatSla} tone="danger" />
        <StatCard label="Selesai Telat SLA" value={r.totals.selesaiTerlambatSla} tone="danger" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tren Aduan 7 Hari</CardTitle>
            <CardDescription>Jumlah aduan masuk per hari.</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart data={r.trend7Hari} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Aduan per Cabang</CardTitle>
            <CardDescription>Total vs aduan aktif (bulan berjalan).</CardDescription>
          </CardHeader>
          <CardContent>
            <PerCabangChart data={r.perCabang} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Cabang Perlu Perhatian</CardTitle>
            <CardDescription>Skor gabungan SLA, aktif, ditunda, prioritas tinggi.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {r.cabangPerluPerhatian.length === 0 ? (
              <p className="text-sm text-muted-foreground">Semua cabang dalam kondisi normal.</p>
            ) : (
              r.cabangPerluPerhatian.map((c) => (
                <div key={c.branchCode} className="flex items-center justify-between rounded-md border p-3 text-sm">
                  <div>
                    <p className="font-medium">{c.branchName}</p>
                    <p className="text-xs text-muted-foreground">{c.alasan}</p>
                  </div>
                  <Badge variant="warn">Skor {c.score}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Gangguan Dominan</CardTitle>
            <CardDescription>Top 5 jenis gangguan.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {r.gangguanDominan.map((g) => (
              <div key={g.jenis} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <span>{COMPLAINT_TYPE_LABEL[g.jenis as keyof typeof COMPLAINT_TYPE_LABEL] ?? g.jenis}</span>
                <Badge variant="info">{g.jumlah}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <ComplaintTableCard title="Aduan Terbaru" rows={aduanTerbaru} />
      <ComplaintTableCard title="Fokus Penanganan" rows={fokus} highlightSla />
      <ComplaintTableCard title="Aduan Selesai" rows={selesai} />
    </>
  );
}

function ComplaintTableCard({
  title,
  rows,
  highlightSla,
}: {
  title: string;
  rows: any[];
  highlightSla?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Belum ada data.</p>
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
                  <TD className="font-mono text-xs">{c.ticketId}</TD>
                  <TD>{c.branch?.code}</TD>
                  <TD>
                    <div className="font-medium">{c.customerName}</div>
                    <div className="text-xs text-muted-foreground">{c.customerPhone}</div>
                  </TD>
                  <TD className="text-xs">{COMPLAINT_TYPE_LABEL[c.complaintType as keyof typeof COMPLAINT_TYPE_LABEL]}</TD>
                  <TD>
                    <Badge variant={c.priority === 'DARURAT' ? 'destructive' : c.priority === 'TINGGI' ? 'warn' : 'muted'}>
                      {PRIORITY_LABEL[c.priority as keyof typeof PRIORITY_LABEL]}
                    </Badge>
                  </TD>
                  <TD>
                    <Badge variant={c.status === 'SELESAI' ? 'success' : c.status === 'BATAL' ? 'muted' : 'info'}>
                      {STATUS_LABEL[c.status as keyof typeof STATUS_LABEL]}
                    </Badge>
                  </TD>
                  <TD className="text-xs text-muted-foreground">{formatDateID(c.receivedAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
