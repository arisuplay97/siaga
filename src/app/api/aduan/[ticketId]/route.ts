import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { findAduanByTicket, updateAduan } from '@/lib/aduan-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PatchBody = z.object({
  status: z.enum(['BARU', 'PROSES', 'SELESAI', 'DITUNDA', 'BATAL']).optional(),
  priority: z.enum(['RENDAH', 'SEDANG', 'TINGGI', 'DARURAT']).optional(),
  assignedUnit: z.string().max(240).optional().nullable(),
  followUpNote: z.string().max(4000).optional().nullable(),
});

async function authorizeForTicket(ticketId: string) {
  const session = await getServerSession(authOptions);
  if (!session) return { error: 'UNAUTHORIZED' as const };
  const role = (session.user as any).role as string;
  const branchId = (session.user as any).branchId as string | null;
  if (role === 'DIREKSI') return { error: 'FORBIDDEN' as const, role };
  const a = await prisma.complaint.findUnique({ where: { ticketId: ticketId.toUpperCase() } });
  if (!a) return { error: 'NOT_FOUND' as const };
  if ((role === 'CABANG' || role === 'PETUGAS') && a.branchId !== branchId) {
    return { error: 'BRANCH_FORBIDDEN' as const };
  }
  return { session, role, branchId, complaint: a };
}

export async function GET(_req: NextRequest, { params }: { params: { ticketId: string } }) {
  const a = await findAduanByTicket(params.ticketId);
  if (!a) return NextResponse.json({ ok: false, error: 'NOT_FOUND' }, { status: 404 });
  return NextResponse.json({ ok: true, complaint: a });
}

export async function PATCH(req: NextRequest, { params }: { params: { ticketId: string } }) {
  const auth = await authorizeForTicket(params.ticketId);
  if ('error' in auth) {
    const status = auth.error === 'UNAUTHORIZED' ? 401 : auth.error === 'NOT_FOUND' ? 404 : 403;
    return NextResponse.json({ ok: false, error: auth.error }, { status });
  }
  let json: unknown;
  try { json = await req.json(); } catch { return NextResponse.json({ ok: false, error: 'INVALID_JSON' }, { status: 400 }); }
  const parsed = PatchBody.safeParse(json);
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'VALIDATION', detail: parsed.error.flatten() }, { status: 400 });

  const updated = await updateAduan(
    auth.complaint.ticketId,
    parsed.data,
    {
      id: (auth.session!.user as any).id,
      name: auth.session!.user?.name ?? null,
      source: auth.role === 'CABANG' || auth.role === 'PETUGAS' ? 'WEB_CABANG' : 'WEB_ADMIN',
    },
  );
  return NextResponse.json({ ok: true, complaint: updated });
}
