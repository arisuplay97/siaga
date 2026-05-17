import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { normalizePhone, sanitizeText } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Patch = z.object({
  name: z.string().min(2).max(120).optional(),
  password: z.string().min(8).max(200).optional(),
  phone: z.string().max(30).nullable().optional(),
  role: z.enum(['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS', 'DIREKSI']).optional(),
  branchCode: z.string().max(10).nullable().optional(),
  isActive: z.boolean().optional(),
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
  if (parsed.data.name !== undefined) data.name = sanitizeText(parsed.data.name, 120);
  if (parsed.data.role !== undefined) data.role = parsed.data.role;
  if (parsed.data.isActive !== undefined) data.isActive = parsed.data.isActive;
  if (parsed.data.phone !== undefined) data.phone = parsed.data.phone ? normalizePhone(parsed.data.phone) : null;

  if (parsed.data.branchCode !== undefined) {
    if (parsed.data.branchCode === null || parsed.data.branchCode === '') {
      data.branchId = null;
    } else {
      const b = await prisma.branch.findUnique({ where: { code: parsed.data.branchCode.toUpperCase() } });
      if (!b) return NextResponse.json({ ok: false, error: 'BRANCH_NOT_FOUND' }, { status: 400 });
      data.branchId = b.id;
    }
  }

  if (parsed.data.password) {
    data.passwordHash = await bcrypt.hash(parsed.data.password, 10);
  }

  const updated = await prisma.user.update({ where: { id: params.id }, data });
  return NextResponse.json({ ok: true, user: { id: updated.id } });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ ok: false, error: 'FORBIDDEN' }, { status: 403 });
  }
  // Soft delete: set isActive=false agar audit log tetap utuh
  await prisma.user.update({ where: { id: params.id }, data: { isActive: false } });
  return NextResponse.json({ ok: true });
}
