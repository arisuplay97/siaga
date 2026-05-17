import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { cekTagihan } from '@/lib/billing';
import { rateLimit } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });
  const url = new URL(req.url);
  const no = url.searchParams.get('no') ?? '';
  if (!no) return NextResponse.json({ ok: false, error: 'NO_PEL_REQUIRED' }, { status: 400 });
  const r = rateLimit(`billing:${(session.user as any).id ?? 'anon'}`, 30, 60_000);
  if (!r.ok) return NextResponse.json({ ok: false, error: 'RATE_LIMIT' }, { status: 429 });
  const result = await cekTagihan(no);
  // Pastikan token tidak bocor: cekTagihan tidak mengembalikan token.
  return NextResponse.json({ ok: true, result });
}
