import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';
import { askTiaraDireksi, geminiAvailable } from '@/lib/gemini';
import { buildRingkasan } from '@/lib/insight';
import { prisma } from '@/lib/prisma';
import { sanitizeText } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z.object({
  question: z.string().min(2).max(2000),
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    text: z.string().max(4000),
  })).max(20).optional(),
});

function fallbackAnswer(ringkasan: any, q: string): string {
  const t = ringkasan.totals;
  const top = ringkasan.cabangPerluPerhatian?.[0];
  const ganggu = ringkasan.gangguanDominan?.[0];
  return [
    `Mode fallback (Gemini belum aktif).`,
    `Pertanyaan: "${q}"`,
    `Ringkasan: total ${t.totalAduan}, aktif ${t.aktif}, lewat SLA ${t.aktifLewatSla}, selesai ${t.selesai}.`,
    top ? `Cabang prioritas: *${top.branchName}* (skor ${top.score}, ${top.alasan}).` : null,
    ganggu ? `Gangguan dominan: *${ganggu.jenis}* sebanyak ${ganggu.jumlah}.` : null,
    `Efektivitas penyelesaian ${ringkasan.efektivitas.persenSelesai}%, SLA tepat ${ringkasan.efektivitas.persenSlaTepat}%.`,
    `Aktifkan GEMINI_API_KEY untuk jawaban naratif.`,
  ].filter(Boolean).join('\n');
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });
  const role = (session.user as any).role as string;
  if (!['SUPER_ADMIN', 'ADMIN_PUSAT', 'DIREKSI'].includes(role)) {
    return NextResponse.json({ ok: false, error: 'FORBIDDEN' }, { status: 403 });
  }

  let json: unknown;
  try { json = await req.json(); }
  catch { return NextResponse.json({ ok: false, error: 'INVALID_JSON' }, { status: 400 }); }
  const parsed = Body.safeParse(json);
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'VALIDATION' }, { status: 400 });

  const ringkasan = await buildRingkasan();
  const q = sanitizeText(parsed.data.question, 2000);

  if (!geminiAvailable()) {
    const text = fallbackAnswer(ringkasan, q);
    await prisma.aiLog.create({
      data: {
        userName: session.user?.name ?? null, feature: 'DIREKSI', question: q,
        model: null, status: 'FALLBACK', answerSummary: text.slice(0, 800),
      },
    }).catch(() => {});
    return NextResponse.json({ ok: true, text, fallback: true });
  }

  const r = await askTiaraDireksi(q, ringkasan, parsed.data.history ?? []);
  await prisma.aiLog.create({
    data: {
      userName: session.user?.name ?? null,
      feature: 'DIREKSI',
      question: q,
      model: r.model,
      status: r.ok ? 'OK' : 'ERROR',
      answerSummary: (r.text ?? '').slice(0, 800),
      rawError: r.error?.slice(0, 800) ?? null,
    },
  }).catch(() => {});

  if (!r.ok) {
    const text = fallbackAnswer(ringkasan, q);
    return NextResponse.json({ ok: true, text, fallback: true, error: r.error });
  }
  return NextResponse.json({ ok: true, text: r.text, model: r.model });
}
