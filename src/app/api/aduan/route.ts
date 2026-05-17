import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { createAduan } from '@/lib/aduan-service';
import type { ComplaintType, Priority } from '@prisma/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z.object({
  branchCode: z.string().min(2).max(10),
  region: z.string().optional().nullable(),
  customerNumber: z.string().optional().nullable(),
  customerName: z.string().min(2).max(200),
  customerPhone: z.string().min(7).max(30),
  complaintType: z.enum([
    'AIR_MATI', 'TEKANAN_RENDAH', 'AIR_KERUH', 'PIPA_BOCOR',
    'METER_BERMASALAH', 'TAGIHAN', 'SAMBUNGAN_BARU', 'LAINNYA',
  ]),
  priority: z.enum(['RENDAH', 'SEDANG', 'TINGGI', 'DARURAT']).optional(),
  description: z.string().min(3).max(4000),
  locationDetail: z.string().max(2000).optional().nullable(),
  mapsLink: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().url().max(800).nullable().optional()),
});

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });
  const role = (session.user as any).role as string;
  const branchId = (session.user as any).branchId as string | null;
  const url = new URL(req.url);
  const take = Math.min(100, parseInt(url.searchParams.get('take') ?? '20', 10) || 20);
  const skip = Math.max(0, parseInt(url.searchParams.get('skip') ?? '0', 10) || 0);
  const where: any = {};
  if (role === 'CABANG' || role === 'PETUGAS') where.branchId = branchId;
  const items = await prisma.complaint.findMany({
    where,
    include: { branch: true },
    orderBy: { receivedAt: 'desc' },
    take, skip,
  });
  return NextResponse.json({ ok: true, items });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });
  const role = (session.user as any).role as string;
  const userBranchId = (session.user as any).branchId as string | null;

  if (!['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS'].includes(role)) {
    return NextResponse.json({ ok: false, error: 'FORBIDDEN' }, { status: 403 });
  }

  let json: unknown;
  try { json = await req.json(); }
  catch { return NextResponse.json({ ok: false, error: 'INVALID_JSON' }, { status: 400 }); }

  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'VALIDATION', detail: parsed.error.flatten() }, { status: 400 });
  }

  // RBAC: cabang/petugas hanya bisa input untuk cabangnya sendiri
  if (role === 'CABANG' || role === 'PETUGAS') {
    if (!userBranchId) return NextResponse.json({ ok: false, error: 'NO_BRANCH' }, { status: 403 });
    const own = await prisma.branch.findUnique({ where: { id: userBranchId } });
    if (!own || own.code !== parsed.data.branchCode.toUpperCase()) {
      return NextResponse.json({ ok: false, error: 'BRANCH_FORBIDDEN' }, { status: 403 });
    }
  }

  try {
    const created = await createAduan({
      ...parsed.data,
      complaintType: parsed.data.complaintType as ComplaintType,
      priority: (parsed.data.priority ?? 'SEDANG') as Priority,
      source: role === 'CABANG' || role === 'PETUGAS' ? 'WEB_CABANG' : 'WEB_ADMIN',
      actor: { id: (session.user as any).id, name: session.user?.name ?? null },
    });
    return NextResponse.json({ ok: true, ticketId: created.ticketId, complaint: created });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message ?? 'CREATE_FAILED' }, { status: 400 });
  }
}
