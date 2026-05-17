import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { normalizePhone, sanitizeText } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z.object({
  name: z.string().min(2).max(120),
  username: z.string().min(3).max(40).regex(/^[a-zA-Z0-9._-]+$/),
  password: z.string().min(8).max(200),
  phone: z.string().max(30).optional().nullable(),
  role: z.enum(['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS', 'DIREKSI']),
  branchCode: z.string().max(10).optional().nullable(),
  isActive: z.boolean().default(true),
});

function isAdmin(role?: string) {
  return role === 'SUPER_ADMIN' || role === 'ADMIN_PUSAT';
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });
  if (!isAdmin((session.user as any).role)) return NextResponse.json({ ok: false, error: 'FORBIDDEN' }, { status: 403 });

  const users = await prisma.user.findMany({
    include: { branch: true },
    orderBy: [{ role: 'asc' }, { name: 'asc' }],
  });
  return NextResponse.json({
    ok: true,
    items: users.map((u) => ({
      id: u.id, name: u.name, username: u.username, phone: u.phone, role: u.role,
      branchId: u.branchId, branchCode: u.branch?.code ?? null, branchName: u.branch?.name ?? null,
      isActive: u.isActive, createdAt: u.createdAt,
    })),
  });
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

  let branchId: string | null = null;
  if (parsed.data.branchCode) {
    const b = await prisma.branch.findUnique({ where: { code: parsed.data.branchCode.toUpperCase() } });
    if (!b) return NextResponse.json({ ok: false, error: 'BRANCH_NOT_FOUND' }, { status: 400 });
    branchId = b.id;
  }
  if ((parsed.data.role === 'CABANG' || parsed.data.role === 'PETUGAS') && !branchId) {
    return NextResponse.json({ ok: false, error: 'BRANCH_REQUIRED' }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { username: parsed.data.username.toLowerCase() } });
  if (existing) return NextResponse.json({ ok: false, error: 'USERNAME_TAKEN' }, { status: 400 });

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const phone = parsed.data.phone ? normalizePhone(parsed.data.phone) : null;

  const created = await prisma.user.create({
    data: {
      name: sanitizeText(parsed.data.name, 120),
      username: parsed.data.username.toLowerCase(),
      passwordHash,
      phone,
      role: parsed.data.role,
      branchId,
      isActive: parsed.data.isActive,
    },
  });
  return NextResponse.json({ ok: true, user: { id: created.id, username: created.username } });
}
