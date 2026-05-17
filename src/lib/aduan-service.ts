/**
 * Service layer aduan: dipakai dari API route, server action, dan WA webhook.
 * Semua perubahan status menulis statusLog (audit trail).
 */
import { prisma } from './prisma';
import { generateTicketId, normalizePhone, sanitizeText } from './security';
import { slaHoursForPriority } from './sla';
import { sendText, sendMediaWithFallback, isWithin24hWindow } from './whatsapp';
import { logger } from './logger';
import type {
  ComplaintSource,
  ComplaintStatus,
  ComplaintType,
  Priority,
} from '@prisma/client';

export type CreateAduanArgs = {
  branchCode: string;
  region?: string | null;
  customerNumber?: string | null;
  customerName: string;
  customerPhone: string;
  complaintType: ComplaintType;
  priority?: Priority;
  description: string;
  locationDetail?: string | null;
  mapsLink?: string | null;
  source?: ComplaintSource;
  actor?: { id?: string | null; name?: string | null };
};

const STATUS_LABEL_PEL: Record<ComplaintStatus, string> = {
  BARU: 'BARU',
  PROSES: 'sedang DIPROSES',
  SELESAI: 'SELESAI',
  DITUNDA: 'DITUNDA',
  BATAL: 'DIBATALKAN',
};

export async function createAduan(args: CreateAduanArgs) {
  const branch = await prisma.branch.findUnique({ where: { code: args.branchCode.toUpperCase() } });
  if (!branch || !branch.isActive) {
    throw new Error(`Cabang dengan kode ${args.branchCode} tidak ditemukan atau tidak aktif.`);
  }
  const priority = args.priority ?? 'SEDANG';
  const slaHours = slaHoursForPriority(priority);
  const phone = normalizePhone(args.customerPhone);

  // unique ticketId loop (very small probability collision because 32^6)
  let ticketId = generateTicketId(branch.code);
  for (let i = 0; i < 5; i++) {
    const exists = await prisma.complaint.findUnique({ where: { ticketId } });
    if (!exists) break;
    ticketId = generateTicketId(branch.code);
  }

  const created = await prisma.complaint.create({
    data: {
      ticketId,
      branchId: branch.id,
      region: sanitizeText(args.region ?? '', 120) || null,
      customerNumber: sanitizeText(args.customerNumber ?? '', 30) || null,
      customerName: sanitizeText(args.customerName, 200) || 'Pelanggan',
      customerPhone: phone || sanitizeText(args.customerPhone, 30),
      complaintType: args.complaintType,
      priority,
      status: 'BARU',
      description: sanitizeText(args.description, 4000),
      locationDetail: sanitizeText(args.locationDetail ?? '', 1000) || null,
      mapsLink: sanitizeText(args.mapsLink ?? '', 500) || null,
      slaHours,
      source: args.source ?? 'WEB_ADMIN',
      createdById: args.actor?.id ?? null,
      updatedById: args.actor?.id ?? null,
    },
    include: { branch: true },
  });

  await prisma.complaintStatusLog.create({
    data: {
      complaintId: created.id,
      oldStatus: null,
      newStatus: 'BARU',
      note: 'Aduan dibuat',
      actorId: args.actor?.id ?? null,
      actorName: args.actor?.name ?? null,
      source: args.source ?? 'WEB_ADMIN',
    },
  });

  // notifikasi petugas cabang via WA (broadcast ke semua user role PETUGAS/CABANG di cabang itu)
  notifyBranchPetugas(created.id).catch((e) => logger.error('notifyBranchPetugas', { err: String(e) }));

  // notifikasi pelanggan (boleh kapan saja kalau mereka baru saja kirim WA - within 24h window)
  if (created.customerPhone) {
    notifyCustomerStatus(created.id, 'BARU').catch(() => {});
  }

  return created;
}

export async function updateAduan(
  ticketId: string,
  patch: {
    status?: ComplaintStatus;
    priority?: Priority;
    assignedUnit?: string | null;
    followUpNote?: string | null;
  },
  actor?: { id?: string | null; name?: string | null; source?: ComplaintSource },
) {
  const current = await prisma.complaint.findUnique({ where: { ticketId } });
  if (!current) throw new Error('Aduan tidak ditemukan.');

  const oldStatus = current.status;
  const data: any = { updatedById: actor?.id ?? null };
  if (patch.status && patch.status !== current.status) {
    data.status = patch.status;
    if (patch.status === 'SELESAI') data.completedAt = new Date();
    if (patch.status !== 'SELESAI' && current.completedAt) data.completedAt = null;
  }
  if (patch.priority && patch.priority !== current.priority) {
    data.priority = patch.priority;
    data.slaHours = slaHoursForPriority(patch.priority);
  }
  if (patch.assignedUnit !== undefined) data.assignedUnit = sanitizeText(patch.assignedUnit ?? '', 240) || null;
  if (patch.followUpNote !== undefined) data.followUpNote = sanitizeText(patch.followUpNote ?? '', 4000) || null;

  const updated = await prisma.complaint.update({
    where: { id: current.id },
    data,
    include: { branch: true, photos: { where: { isActive: true } } },
  });

  if (data.status) {
    await prisma.complaintStatusLog.create({
      data: {
        complaintId: current.id,
        oldStatus,
        newStatus: data.status,
        note: patch.followUpNote ?? null,
        actorId: actor?.id ?? null,
        actorName: actor?.name ?? null,
        source: actor?.source ?? null,
      },
    });
    notifyCustomerStatus(updated.id, data.status).catch(() => {});
  }

  return updated;
}

async function notifyBranchPetugas(complaintId: string) {
  const c = await prisma.complaint.findUnique({
    where: { id: complaintId },
    include: { branch: true },
  });
  if (!c) return;
  const recipients = await prisma.user.findMany({
    where: { branchId: c.branchId, isActive: true, role: { in: ['PETUGAS', 'CABANG'] } },
  });
  const msg =
    `*ADUAN BARU - SIAGA TIARA*\n` +
    `Tiket: *${c.ticketId}*\n` +
    `Cabang: ${c.branch.name}\n` +
    `Pelanggan: ${c.customerName}\n` +
    `No HP: ${c.customerPhone}\n` +
    `Jenis: ${c.complaintType}\n` +
    `Prioritas: ${c.priority} (SLA ${c.slaHours} jam)\n` +
    (c.region ? `Wilayah: ${c.region}\n` : '') +
    (c.locationDetail ? `Lokasi: ${c.locationDetail}\n` : '') +
    (c.mapsLink ? `Maps: ${c.mapsLink}\n` : '') +
    `\nKeluhan:\n${c.description}\n\nSegera ditindaklanjuti.`;
  for (const u of recipients) {
    if (!u.phone) continue;
    sendText(u.phone, msg).catch(() => {});
  }
}

async function notifyCustomerStatus(complaintId: string, status: ComplaintStatus) {
  const c = await prisma.complaint.findUnique({
    where: { id: complaintId },
    include: { branch: true, photos: { where: { isActive: true, photoType: 'FOTO_SELESAI' } } },
  });
  if (!c || !c.customerPhone) return;

  const within = await isWithin24hWindow(c.customerPhone);
  if (!within) {
    await prisma.whatsAppLog.create({
      data: {
        phone: c.customerPhone,
        type: 'OUT',
        ticketId: c.ticketId,
        replyMessage: `Notif status ${status} tidak dikirim (di luar window 24 jam).`,
        sendStatus: 'OUT_OF_WINDOW',
      },
    });
    return;
  }

  const baseMsg =
    `*Update Aduan ${c.ticketId}*\n` +
    `Pelanggan Yth. ${c.customerName},\n` +
    `Status aduan Anda saat ini: *${STATUS_LABEL_PEL[status]}*.\n` +
    (c.followUpNote ? `Catatan: ${c.followUpNote}\n` : '');

  if (status === 'SELESAI') {
    const closingMsg =
      baseMsg +
      `\nTerima kasih atas kesabaran Anda. ` +
      `Apabila masalah belum tuntas, balas pesan ini.`;
    const fotoSelesai = c.photos[0];
    if (fotoSelesai?.mediaUrl) {
      await sendMediaWithFallback(c.customerPhone, fotoSelesai.mediaUrl, closingMsg);
    } else {
      await sendText(c.customerPhone, closingMsg);
    }
  } else {
    await sendText(c.customerPhone, baseMsg);
  }
}

export async function findAduanByTicket(ticketId: string) {
  return prisma.complaint.findUnique({
    where: { ticketId: ticketId.toUpperCase() },
    include: {
      branch: true,
      photos: { where: { isActive: true }, orderBy: { createdAt: 'desc' } },
      statusLogs: { orderBy: { createdAt: 'desc' } },
    },
  });
}
