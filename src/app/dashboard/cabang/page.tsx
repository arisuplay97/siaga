import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/dashboard/StatCard';
import { Table, TBody, TH, THead, TR, TD } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { isActiveOverdue, isCompletedLate } from '@/lib/sla';
import { COMPLAINT_TYPE_LABEL, PRIORITY_LABEL, STATUS_LABEL } from '@/types/aduan';
import { formatDateID } from '@/lib/utils';
import { redirect } from 'next/navigation';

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
    return (
      <>
        <div>
          <h1 className="text-2xl font-semibold">Dashboard Cabang</h1>
          <p className="text-sm text-muted-foreground">Pilih cabang untuk melihat detail.</p>
        </div>
        <Card>
          <CardContent className="grid gap-3 p-5 md:grid-cols-3">
            {branches.map((b) => (
              <Link key={b.code} href={`/dashboard/cabang?code=${b.code}`}
                className="rounded-md border bg-white p-4 text-sm hover:border-primary hover:shadow-sm">
                <div className="font-semibold">{b.name}</div>
                <div className="text-xs text-muted-foreground">{b.code}</div>
              </Link>
            ))}
          </CardContent>
        </Card>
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

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold">{branch?.name}</h1>
        <p className="text-sm text-muted-foreground">Kode: {branch?.code} · Bulan berjalan</p>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        <StatCard label="Total" value={list.length} />
        <StatCard label="Aktif" value={aktif.length} tone="warn" />
        <StatCard label="Selesai" value={selesai.length} tone="success" />
        <StatCard label="Aktif Lewat SLA" value={aktifLewat.length} tone="danger" />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Aduan Cabang</CardTitle>
          <CardDescription>{list.length} aduan ditampilkan.</CardDescription>
        </CardHeader>
        <CardContent>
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
                  <TD className="font-mono text-xs">{c.ticketId}</TD>
                  <TD>
                    <div>{c.customerName}</div>
                    <div className="text-xs text-muted-foreground">{c.customerPhone}</div>
                  </TD>
                  <TD className="text-xs">{COMPLAINT_TYPE_LABEL[c.complaintType]}</TD>
                  <TD>
                    <Badge variant={c.priority === 'DARURAT' ? 'destructive' : c.priority === 'TINGGI' ? 'warn' : 'muted'}>
                      {PRIORITY_LABEL[c.priority]}
                    </Badge>
                  </TD>
                  <TD>
                    <Badge variant={c.status === 'SELESAI' ? 'success' : c.status === 'BATAL' ? 'muted' : 'info'}>
                      {STATUS_LABEL[c.status]}
                    </Badge>
                  </TD>
                  <TD className="text-xs">{formatDateID(c.receivedAt)}</TD>
                  <TD className="text-xs">
                    {isActiveOverdue(c) ? <Badge variant="destructive">Lewat SLA</Badge>
                      : isCompletedLate(c) ? <Badge variant="warn">Selesai Telat</Badge>
                      : <Badge variant="muted">{c.slaHours}j</Badge>}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
