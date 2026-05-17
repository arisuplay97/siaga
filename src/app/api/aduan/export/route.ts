import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });
  const role = (session.user as any).role as string;
  const branchId = (session.user as any).branchId as string | null;

  const url = new URL(req.url);
  const format = (url.searchParams.get('format') ?? 'csv').toLowerCase();
  const cabang = url.searchParams.get('cabang')?.toUpperCase() ?? '';
  const status = url.searchParams.get('status') ?? '';
  const jenis = url.searchParams.get('jenis') ?? '';
  const bulan = url.searchParams.get('bulan') ?? '';
  const q = (url.searchParams.get('q') ?? '').trim();

  const where: Prisma.ComplaintWhereInput = {};
  if (role === 'CABANG' || role === 'PETUGAS') where.branchId = branchId ?? undefined;
  else if (cabang) {
    const b = await prisma.branch.findUnique({ where: { code: cabang } });
    if (b) where.branchId = b.id;
  }
  if (status) where.status = status as any;
  if (jenis) where.complaintType = jenis as any;
  if (bulan) {
    const [y, m] = bulan.split('-').map(Number);
    if (y && m) where.receivedAt = { gte: new Date(y, m - 1, 1), lt: new Date(y, m, 1) };
  }
  if (q) where.OR = [
    { ticketId: { contains: q.toUpperCase() } },
    { customerNumber: { contains: q } },
    { customerPhone: { contains: q } },
    { customerName: { contains: q, mode: 'insensitive' } },
  ];

  const rows = await prisma.complaint.findMany({
    where,
    include: { branch: true },
    orderBy: { receivedAt: 'desc' },
    take: 5000,
  });

  if (format === 'json') {
    return NextResponse.json({ ok: true, count: rows.length, items: rows });
  }

  const header = [
    'ticketId','cabang','region','customerNumber','customerName','customerPhone',
    'jenis','prioritas','status','slaHours','assignedUnit','description','locationDetail',
    'mapsLink','receivedAt','completedAt','source',
  ];
  const lines = [header.join(',')];
  for (const c of rows) {
    const cells = [
      c.ticketId,
      c.branch.code,
      c.region ?? '',
      c.customerNumber ?? '',
      c.customerName,
      c.customerPhone,
      c.complaintType,
      c.priority,
      c.status,
      String(c.slaHours),
      c.assignedUnit ?? '',
      c.description,
      c.locationDetail ?? '',
      c.mapsLink ?? '',
      c.receivedAt.toISOString(),
      c.completedAt ? c.completedAt.toISOString() : '',
      c.source,
    ].map((v) => {
      const s = String(v ?? '').replace(/"/g, '""');
      return /[,"\n]/.test(s) ? `"${s}"` : s;
    });
    lines.push(cells.join(','));
  }
  return new NextResponse(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="aduan-${Date.now()}.csv"`,
    },
  });
}
