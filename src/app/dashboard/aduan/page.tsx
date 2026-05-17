import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AduanClient } from './AduanClient';
import type { Prisma } from '@prisma/client';

export const dynamic = 'force-dynamic';

type SearchParams = Record<string, string | string[] | undefined>;

export default async function AduanPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getServerSession(authOptions);
  const role = (session!.user as any).role as string;
  const branchId = (session!.user as any).branchId as string | null;

  const branchFilter = (searchParams.cabang as string | undefined)?.toUpperCase() ?? null;
  const status = searchParams.status as string | undefined;
  const jenis = searchParams.jenis as string | undefined;
  const bulan = searchParams.bulan as string | undefined; // YYYY-MM
  const q = (searchParams.q as string | undefined)?.trim() ?? '';
  const page = Math.max(1, parseInt((searchParams.page as string) ?? '1', 10) || 1);
  const take = 20;

  const branches = await prisma.branch.findMany({ where: { isActive: true }, orderBy: { code: 'asc' } });

  const where: Prisma.ComplaintWhereInput = {};
  if (role === 'CABANG' || role === 'PETUGAS') {
    if (branchId) where.branchId = branchId;
  } else if (branchFilter) {
    const b = branches.find((x) => x.code === branchFilter);
    if (b) where.branchId = b.id;
  }
  if (status) where.status = status as any;
  if (jenis) where.complaintType = jenis as any;
  if (bulan) {
    const [y, m] = bulan.split('-').map(Number);
    if (y && m) {
      const from = new Date(y, m - 1, 1);
      const to = new Date(y, m, 1);
      where.receivedAt = { gte: from, lt: to };
    }
  }
  if (q) {
    where.OR = [
      { ticketId: { contains: q.toUpperCase() } },
      { customerNumber: { contains: q } },
      { customerPhone: { contains: q } },
      { customerName: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.complaint.findMany({
      where,
      include: { branch: true, photos: { where: { isActive: true } } },
      orderBy: { receivedAt: 'desc' },
      skip: (page - 1) * take,
      take,
    }),
    prisma.complaint.count({ where }),
  ]);

  return (
    <AduanClient
      role={role}
      branches={branches.map((b) => ({ id: b.id, code: b.code, name: b.name }))}
      filters={{
        cabang: branchFilter ?? '',
        status: status ?? '',
        jenis: jenis ?? '',
        bulan: bulan ?? '',
        q,
      }}
      items={JSON.parse(JSON.stringify(items))}
      total={total}
      page={page}
      take={take}
    />
  );
}
