import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { sanitizeText } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z.object({
  title: z.string().min(2).max(200),
  content: z.string().min(2).max(8000),
  status: z.enum(['DRAFT', 'AKTIF', 'SELESAI']).default('DRAFT'),
  startAt: z.string().datetime().optional().nullable(),
  endAt: z.string().datetime().optional().nullable(),
  repeatHours: z.coerce.number().int().min(0).max(168).optional().nullable(),
});

function isAdmin(role?: string) {
  return role === 'SUPER_ADMIN' || role === 'ADMIN_PUSAT';
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });
  const list = await prisma.announcement.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ ok: true, items: list });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });
  if (!isAdmin((session.user as any).role)) return NextResponse.json({ ok: false, error: 'FORBIDDEN' }, { status: 403 });
  let json: unknown;
  try { json = await req.json(); }
  catch { return NextResponse.json({ ok: false, error: 'INVALID_JSON' }, { status: 400 }); }
  const parsed = Body.safeParse(json);
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'VALIDATION', detail: parsed.error.flatten() }, { status: 400 });
  const { title, content, status, startAt, endAt, repeatHours } = parsed.data;
  const created = await prisma.announcement.create({
    data: {
      title: sanitizeText(title, 200),
      content: sanitizeText(content, 8000),
      status,
      startAt: startAt ? new Date(startAt) : null,
      endAt: endAt ? new Date(endAt) : null,
      repeatHours: repeatHours ?? null,
    },
  });
  return NextResponse.json({ ok: true, announcement: created });
}
