import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { uploadPhotoBuffer } from '@/lib/storage';
import { sanitizeText } from '@/lib/security';
import type { PhotoType } from '@prisma/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES: PhotoType[] = [
  'FOTO_PROSES', 'FOTO_SELESAI', 'FOTO_SEBELUM', 'FOTO_METER_LOKASI', 'FOTO_LAINNYA',
];

export async function POST(req: NextRequest, { params }: { params: { ticketId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });
  const role = (session.user as any).role as string;
  const userBranchId = (session.user as any).branchId as string | null;
  if (role === 'DIREKSI') return NextResponse.json({ ok: false, error: 'FORBIDDEN' }, { status: 403 });

  const ticketId = decodeURIComponent(params.ticketId).toUpperCase();
  const aduan = await prisma.complaint.findUnique({ where: { ticketId } });
  if (!aduan) return NextResponse.json({ ok: false, error: 'NOT_FOUND' }, { status: 404 });
  if ((role === 'CABANG' || role === 'PETUGAS') && aduan.branchId !== userBranchId)
    return NextResponse.json({ ok: false, error: 'BRANCH_FORBIDDEN' }, { status: 403 });

  let form: FormData;
  try { form = await req.formData(); }
  catch { return NextResponse.json({ ok: false, error: 'INVALID_FORM' }, { status: 400 }); }
  const file = form.get('file') as File | null;
  const photoType = String(form.get('photoType') ?? 'FOTO_LAINNYA') as PhotoType;
  const caption = sanitizeText(String(form.get('caption') ?? ''), 800);

  if (!file) return NextResponse.json({ ok: false, error: 'FILE_REQUIRED' }, { status: 400 });
  if (!ALLOWED_TYPES.includes(photoType)) return NextResponse.json({ ok: false, error: 'BAD_TYPE' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ ok: false, error: 'FILE_TOO_LARGE' }, { status: 413 });

  const ab = await file.arrayBuffer();
  const buffer = Buffer.from(ab);
  const safeName = `${ticketId}_${photoType}_${Date.now()}_${(file.name ?? 'foto.jpg').replace(/[^A-Za-z0-9._-]/g, '_')}`;
  const up = await uploadPhotoBuffer(safeName, buffer, file.type || 'image/jpeg');
  if (!up.ok) {
    return NextResponse.json({ ok: false, error: up.error ?? 'UPLOAD_FAILED' }, { status: 500 });
  }

  // Foto Selesai hanya satu yang aktif
  if (photoType === 'FOTO_SELESAI') {
    await prisma.complaintPhoto.updateMany({
      where: { complaintId: aduan.id, photoType: 'FOTO_SELESAI', isActive: true },
      data: { isActive: false },
    });
  }

  const created = await prisma.complaintPhoto.create({
    data: {
      complaintId: aduan.id,
      photoType,
      fileUrl: up.fileUrl,
      mediaUrl: up.mediaUrl,
      driveFileId: up.driveFileId ?? null,
      caption: caption || null,
      uploadedById: (session.user as any).id ?? null,
      uploadedByName: session.user?.name ?? null,
      uploadedByPhone: null,
      isActive: true,
    },
  });

  return NextResponse.json({ ok: true, photo: created });
}

export async function GET(_req: NextRequest, { params }: { params: { ticketId: string } }) {
  const ticketId = decodeURIComponent(params.ticketId).toUpperCase();
  const photos = await prisma.complaintPhoto.findMany({
    where: { complaint: { ticketId }, isActive: true },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ ok: true, photos });
}
