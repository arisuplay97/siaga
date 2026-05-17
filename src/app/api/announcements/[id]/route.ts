import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { sanitizeText } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Patch = z.object({
  title: z.string().min(2).max(200).optional(),
  content: z.string().min(2).max(8000).optional(),
  status: z.enum(['DRAFT', 'AKTIF', 'SELESAI']).optional(),
  startAt: z.string().datetime().nullable().optional(),
  endAt: z.string().datetime().nullable().optional(),
  repeatHours: z.coerce.number().int().min(0).max(168).nullable().optional(),
});

function isAdmin(role?: string) {
  return role === 'SUPER_ADMIN' || role === 'ADMIN_PUSAT';
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ ok: false, error: 'FORBIDDEN' }, { status: 403 });
  }
  let json: unknown;
  try { json = await req.json(); }
  catch { return NextResponse.json({ ok: false, error: 'INVALID_JSON' }, { status: 400 }); }
  const parsed = Patch.safeParse(json);
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'VALIDATION' }, { status: 400 });

  const data: any = {};
  if (parsed.data.title !== undefined) data.title = sanitizeText(parsed.data.title, 200);
  if (parsed.data.content !== undefined) data.content = sanitizeText(parsed.data.content, 8000);
  if (parsed.data.status !== undefined) data.status = parsed.data.status;
  if (parsed.data.startAt !== undefined) data.startAt = parsed.data.startAt ? new Date(parsed.data.startAt) : null;
  if (parsed.data.endAt !== undefined) data.endAt = parsed.data.endAt ? new Date(parsed.data.endAt) : null;
  if (parsed.data.repeatHours !== undefined) data.repeatHours = parsed.data.repeatHours;

  const updated = await prisma.announcement.update({ where: { id: params.id }, data });
  return NextResponse.json({ ok: true, announcement: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ ok: false, error: 'FORBIDDEN' }, { status: 403 });
  }
  await prisma.announcement.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
