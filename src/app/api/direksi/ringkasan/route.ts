import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { buildRingkasan } from '@/lib/insight';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });
  const role = (session.user as any).role as string;
  if (!['SUPER_ADMIN', 'ADMIN_PUSAT', 'DIREKSI'].includes(role)) {
    return NextResponse.json({ ok: false, error: 'FORBIDDEN' }, { status: 403 });
  }
  const r = await buildRingkasan();
  return NextResponse.json({ ok: true, ringkasan: r });
}
