/**
 * WhatsApp webhook - SIAGA TIARA
 * Provider: KIRIMIN_ID (default). Payload diharapkan:
 *   { phone_number, message, sender_name? }
 * Provider lain: kita best-effort baca {from|sender|phone_number} dan {text|message|body}.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { rateLimit, sanitizeText, normalizePhone, verifySignature } from '@/lib/security';
import { sendText, sendMediaWithFallback } from '@/lib/whatsapp';
import { getSession, setSession, clearSession } from '@/lib/wa-session';
import { createAduan, findAduanByTicket, updateAduan } from '@/lib/aduan-service';
import { buildRingkasan } from '@/lib/insight';
import { askTiaraDireksi, geminiAvailable, parseAduanCepat, toWhatsAppText } from '@/lib/gemini';
import { parseAduanFallback } from '@/lib/parser';
import { cekTagihan } from '@/lib/billing';
import { adminMenu, direksiMenu, jenisGangguanList, pelangganMenu, petugasMenu } from '@/lib/wa-menu';
import { COMPLAINT_TYPE_LABEL, PRIORITY_LABEL, STATUS_LABEL } from '@/types/aduan';
import type { ComplaintStatus, ComplaintType, Priority } from '@prisma/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const COMPLAINT_KEYS: ComplaintType[] = [
  'AIR_MATI', 'TEKANAN_RENDAH', 'AIR_KERUH', 'PIPA_BOCOR',
  'METER_BERMASALAH', 'TAGIHAN', 'SAMBUNGAN_BARU', 'LAINNYA',
];
const STATUS_KEYS: ComplaintStatus[] = ['BARU', 'PROSES', 'SELESAI', 'DITUNDA', 'BATAL'];

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') ?? 'webhook';
  const rl = rateLimit(`wa:${ip}`, 120, 60_000);
  if (!rl.ok) return NextResponse.json({ ok: false, error: 'RATE_LIMIT' }, { status: 429 });

  const raw = await req.text();
  const sig = req.headers.get('x-signature') ?? req.headers.get('x-hub-signature-256');
  if (!verifySignature(raw, sig, process.env.WHATSAPP_WEBHOOK_SECRET)) {
    return NextResponse.json({ ok: false, error: 'BAD_SIGNATURE' }, { status: 401 });
  }

  let payload: any = {};
  try { payload = JSON.parse(raw); } catch { /* allow text */ }

  const phoneRaw =
    payload.phone_number ?? payload.from ?? payload.sender ?? payload.msisdn ?? payload?.data?.from;
  const messageRaw =
    payload.message ?? payload.text ?? payload.body ?? payload?.data?.message ?? payload?.data?.text;
  const senderName: string | undefined =
    payload.sender_name ?? payload?.contact?.name ?? payload?.profile?.name;

  const phone = normalizePhone(phoneRaw);
  const message = sanitizeText(messageRaw, 4000);
  if (!phone || !message) {
    return NextResponse.json({ ok: false, error: 'BAD_PAYLOAD' }, { status: 400 });
  }

  // log incoming
  await prisma.whatsAppLog.create({
    data: { phone, type: 'IN', incomingMessage: message, rawPayload: raw.slice(0, 4000) },
  }).catch(() => {});

  try {
    await handleMessage(phone, message, senderName);
  } catch (e) {
    logger.error('wa handler crash', { err: String(e) });
    await sendText(phone, 'Mohon maaf terjadi kendala teknis. Silakan ketik *menu* untuk memulai ulang.').catch(() => {});
  }

  return NextResponse.json({ ok: true });
}

export async function GET() {
  // verification handshake (some providers do GET ping)
  return NextResponse.json({ ok: true, service: 'SIAGA-TIARA-WA' });
}

// ============================================================================
// HANDLER
// ============================================================================

async function handleMessage(phone: string, msg: string, senderName?: string) {
  const lower = msg.trim().toLowerCase();

  // Global commands
  if (['menu', 'home', 'hi', 'halo', 'mulai', 'start'].includes(lower)) {
    return openMainMenu(phone, senderName);
  }
  if (['batal', 'cancel', 'selesai', 'exit', 'keluar'].includes(lower)) {
    await clearSession(phone);
    return sendText(phone, 'Sesi diakhiri. Terima kasih telah menggunakan *SIAGA TIARA*. Ketik *menu* kapan saja untuk memulai lagi.');
  }

  const user = await prisma.user.findFirst({ where: { phone, isActive: true }, include: { branch: true } });
  const role = user?.role ?? null;

  const sess = await getSession(phone);
  if (sess.state === 'IDLE') return openMainMenu(phone, senderName);

  // Route to flow handler
  if (role === 'DIREKSI') return handleDireksi(phone, msg, lower, sess, user!);
  if (role === 'ADMIN_PUSAT' || role === 'SUPER_ADMIN') return handleAdmin(phone, msg, lower, sess, user!);
  if (role === 'PETUGAS' || role === 'CABANG') return handlePetugas(phone, msg, lower, sess, user!);
  return handlePelanggan(phone, msg, lower, sess, senderName);
}

async function openMainMenu(phone: string, senderName?: string) {
  const user = await prisma.user.findFirst({ where: { phone, isActive: true }, include: { branch: true } });
  if (user?.role === 'DIREKSI') {
    await setSession(phone, 'DIREKSI_MENU');
    return sendText(phone, direksiMenu(user.name));
  }
  if (user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN_PUSAT') {
    await setSession(phone, 'ADMIN_MENU');
    return sendText(phone, adminMenu(user.name));
  }
  if (user?.role === 'PETUGAS' || user?.role === 'CABANG') {
    await setSession(phone, 'PETUGAS_MENU');
    return sendText(phone, petugasMenu(user.name));
  }
  await setSession(phone, 'MAIN_MENU');
  return sendText(phone, pelangganMenu(senderName));
}

// ============================================================================
// PELANGGAN
// ============================================================================
async function handlePelanggan(phone: string, msg: string, lower: string, sess: any, senderName?: string) {
  const data: any = sess.data?.draft ?? {};

  switch (sess.state) {
    case 'MAIN_MENU': {
      if (lower === '1') return startBuatAduan(phone, senderName);
      if (lower === '2') return startAduanCepat(phone);
      if (lower === '3') {
        await setSession(phone, 'PEL_CEK_STATUS');
        return sendText(phone, 'Masukkan *ID Tiket* (contoh: PRY-8FQ2KD).');
      }
      if (lower === '4') return showRiwayatPelanggan(phone);
      if (lower === '5') {
        await setSession(phone, 'PEL_CEK_TAGIHAN');
        return sendText(phone, 'Masukkan *Nomor Pelanggan* PDAM Anda.');
      }
      if (lower === '6') return showInfoLayanan(phone);
      return sendText(phone, 'Pilihan tidak dikenali. ' + pelangganMenu(senderName));
    }

    // ===== Buat Aduan terstruktur =====
    case 'PEL_BUAT_ADUAN_CABANG': {
      const branch = await pickBranchByText(msg);
      if (!branch) return sendText(phone, 'Cabang tidak dikenali. Balas dengan *kode cabang* (contoh: PRY) atau ketik *list* untuk daftar.');
      data.branchCode = branch.code;
      await setSession(phone, 'PEL_BUAT_ADUAN_NAMA', { draft: data });
      return sendText(phone, `Cabang dipilih: *${branch.name}*.\nMasukkan *Nama* Anda.`);
    }
    case 'PEL_BUAT_ADUAN_NAMA': {
      data.customerName = sanitizeText(msg, 200);
      await setSession(phone, 'PEL_BUAT_ADUAN_NOPEL', { draft: data });
      return sendText(phone, 'Masukkan *Nomor Pelanggan* (kosongkan dengan ketik "-" jika tidak punya).');
    }
    case 'PEL_BUAT_ADUAN_NOPEL': {
      data.customerNumber = msg.trim() === '-' ? null : sanitizeText(msg, 30);
      await setSession(phone, 'PEL_BUAT_ADUAN_JENIS', { draft: data });
      return sendText(phone, 'Pilih *Jenis Gangguan*:\n' + jenisGangguanList());
    }
    case 'PEL_BUAT_ADUAN_JENIS': {
      const t = pickComplaintTypeByText(msg);
      if (!t) return sendText(phone, 'Pilihan tidak dikenali.\n' + jenisGangguanList());
      data.complaintType = t;
      await setSession(phone, 'PEL_BUAT_ADUAN_DESC', { draft: data });
      return sendText(phone, 'Tulis *Keterangan* keluhan Anda secara singkat.');
    }
    case 'PEL_BUAT_ADUAN_DESC': {
      data.description = sanitizeText(msg, 4000);
      await setSession(phone, 'PEL_BUAT_ADUAN_LOKASI', { draft: data });
      return sendText(phone, 'Tulis *Lokasi/Patokan* (atau "-" untuk lewati). Boleh juga sertakan link Google Maps.');
    }
    case 'PEL_BUAT_ADUAN_LOKASI': {
      const text = msg.trim();
      data.locationDetail = text === '-' ? null : sanitizeText(text, 1000);
      const m = /(https?:\/\/\S+)/.exec(text);
      data.mapsLink = m ? m[1] : null;
      data.priority = 'SEDANG';
      const summary = buildAduanSummary(data);
      await setSession(phone, 'PEL_BUAT_ADUAN_KONFIRMASI', { draft: data });
      return sendText(phone, summary + '\n\nKetik *YA* untuk menyimpan, *EDIT* untuk mulai ulang, atau *batal*.');
    }
    case 'PEL_BUAT_ADUAN_KONFIRMASI': {
      if (lower === 'ya' || lower === 'simpan') {
        try {
          const c = await createAduan({
            branchCode: data.branchCode,
            customerName: data.customerName ?? senderName ?? 'Pelanggan',
            customerPhone: phone,
            customerNumber: data.customerNumber,
            complaintType: data.complaintType,
            priority: data.priority ?? 'SEDANG',
            description: data.description,
            locationDetail: data.locationDetail,
            mapsLink: data.mapsLink,
            source: 'WHATSAPP_PELANGGAN',
          });
          await clearSession(phone);
          return sendText(phone,
            `Aduan tercatat dengan tiket *${c.ticketId}*.\n` +
            `Estimasi penanganan: ${c.slaHours} jam.\n` +
            `Petugas cabang ${c.branch.name} telah dinotifikasi.\n\n` +
            `Ketik *menu* untuk kembali ke menu utama.`);
        } catch (e: any) {
          return sendText(phone, `Gagal menyimpan aduan: ${e.message}. Ketik *menu* untuk memulai ulang.`);
        }
      }
      if (lower === 'edit' || lower === 'ulang') return startBuatAduan(phone, senderName);
      return sendText(phone, 'Balas *YA* untuk menyimpan, *EDIT* untuk mulai ulang.');
    }

    // ===== Aduan Cepat =====
    case 'PEL_CEPAT_CABANG': {
      const branch = await pickBranchByText(msg);
      if (!branch) return sendText(phone, 'Cabang tidak dikenali. Balas dengan *kode cabang* (contoh: PRY) atau ketik *list*.');
      data.branchCode = branch.code;
      await setSession(phone, 'PEL_CEPAT_PESAN', { draft: data });
      return sendText(phone,
        `Cabang dipilih: *${branch.name}*.\n` +
        `Sekarang kirim satu pesan berisi:\n` +
        `- Nomor Pelanggan\n- Keluhan Anda\n- Patokan / lokasi\n\n` +
        `Sistem akan parsing otomatis.`);
    }
    case 'PEL_CEPAT_PESAN': {
      let parsed = (geminiAvailable() ? (await parseAduanCepat(msg)).data ?? null : null);
      if (!parsed) parsed = parseAduanFallback(msg);
      const draft = {
        branchCode: data.branchCode,
        customerName: senderName ?? 'Pelanggan',
        customerPhone: phone,
        customerNumber: parsed.customerNumber,
        complaintType: parsed.complaintType,
        priority: parsed.prioritySuggestion,
        description: parsed.description ?? msg,
        locationDetail: parsed.locationDetail,
        mapsLink: /(https?:\/\/\S+)/.exec(msg)?.[1] ?? null,
      };
      await setSession(phone, 'PEL_CEPAT_KONFIRMASI', { draft });
      return sendText(phone,
        `Saya membaca aduan Anda sebagai berikut:\n\n` +
        buildAduanSummary(draft) +
        `\n\nKetik *YA* untuk menyimpan, atau *PERBAIKI* untuk input manual.`);
    }
    case 'PEL_CEPAT_KONFIRMASI': {
      if (lower === 'ya') {
        try {
          const c = await createAduan({
            branchCode: data.branchCode,
            customerName: data.customerName,
            customerPhone: phone,
            customerNumber: data.customerNumber,
            complaintType: data.complaintType as ComplaintType,
            priority: data.priority as Priority,
            description: data.description,
            locationDetail: data.locationDetail,
            mapsLink: data.mapsLink,
            source: 'ADUAN_CEPAT',
          });
          await clearSession(phone);
          return sendText(phone, `Aduan cepat tersimpan: *${c.ticketId}*. Petugas akan menindaklanjuti dalam ${c.slaHours} jam.`);
        } catch (e: any) {
          return sendText(phone, `Gagal menyimpan: ${e.message}.`);
        }
      }
      if (lower === 'perbaiki') return startBuatAduan(phone, senderName);
      return sendText(phone, 'Balas *YA* untuk simpan atau *PERBAIKI*.');
    }

    // ===== Cek status =====
    case 'PEL_CEK_STATUS': {
      const ticket = msg.trim().toUpperCase();
      const a = await findAduanByTicket(ticket);
      if (!a) return sendText(phone, `Tiket *${ticket}* tidak ditemukan. Ketik *menu* untuk kembali.`);
      const txt = renderTicketForCustomer(a);
      await clearSession(phone);
      return sendText(phone, txt);
    }

    case 'PEL_CEK_TAGIHAN': {
      const r = await cekTagihan(msg.trim(), phone);
      await clearSession(phone);
      return sendText(phone, r.message);
    }
  }

  return sendText(phone, pelangganMenu(senderName));
}

async function startBuatAduan(phone: string, senderName?: string) {
  const branchesText = await renderBranchList();
  await setSession(phone, 'PEL_BUAT_ADUAN_CABANG', { draft: {} });
  return sendText(phone, `*Buat Aduan Baru*\nPilih cabang Anda dengan kode (contoh: PRY).\n\n${branchesText}`);
}
async function startAduanCepat(phone: string) {
  const branchesText = await renderBranchList();
  await setSession(phone, 'PEL_CEPAT_CABANG', { draft: {} });
  return sendText(phone, `*Aduan Cepat*\nPilih cabang Anda dengan kode (contoh: PRY).\n\n${branchesText}`);
}

async function showRiwayatPelanggan(phone: string) {
  const list = await prisma.complaint.findMany({
    where: { customerPhone: phone },
    include: { branch: true, photos: { where: { isActive: true, photoType: 'FOTO_SELESAI' } } },
    orderBy: { receivedAt: 'desc' },
    take: 5,
  });
  if (list.length === 0) {
    return sendText(phone, 'Belum ada riwayat aduan dari nomor ini.');
  }
  const lines = list.map((c) => {
    const link = c.photos[0]?.fileUrl ? `\nDokumentasi: ${c.photos[0].fileUrl}` : '';
    return `*${c.ticketId}* · ${COMPLAINT_TYPE_LABEL[c.complaintType]} · ${STATUS_LABEL[c.status]}\n` +
      `Cabang: ${c.branch.name}\n` +
      `Masuk: ${c.receivedAt.toLocaleString('id-ID')}${link}`;
  });
  return sendText(phone, '*Riwayat Aduan Anda*\n\n' + lines.join('\n\n'));
}

function showInfoLayanan(phone: string) {
  return sendText(phone,
    `*Info Layanan PERUMDAM Tirta Ardhia Rinjani*\n` +
    `- Layanan SIAGA TIARA aktif 24/7 melalui WhatsApp.\n` +
    `- Tiket akan tercatat otomatis dan dikirim ke cabang terkait.\n` +
    `- SLA penanganan: Darurat 2 jam, Tinggi 4 jam, Sedang 8 jam, Rendah 24 jam.\n` +
    `- Pembayaran tagihan hanya melalui channel resmi PERUMDAM.\n\n` +
    `Ketik *menu* untuk kembali.`);
}

function buildAduanSummary(d: any) {
  return [
    '*Konfirmasi Aduan*',
    `Cabang: ${d.branchCode}`,
    `Nama: ${d.customerName ?? '-'}`,
    `No HP: (otomatis dari WhatsApp)`,
    `No Pelanggan: ${d.customerNumber ?? '-'}`,
    `Jenis: ${d.complaintType ? COMPLAINT_TYPE_LABEL[d.complaintType as ComplaintType] : '-'}`,
    `Prioritas: ${d.priority ? PRIORITY_LABEL[d.priority as Priority] : 'SEDANG'}`,
    `Keterangan: ${d.description ?? '-'}`,
    d.locationDetail ? `Lokasi: ${d.locationDetail}` : null,
    d.mapsLink ? `Maps: ${d.mapsLink}` : null,
  ].filter(Boolean).join('\n');
}

function renderTicketForCustomer(a: any) {
  const lines = [
    `*Status Aduan ${a.ticketId}*`,
    `Cabang: ${a.branch.name}`,
    `Pelanggan: ${a.customerName}`,
    `Jenis: ${COMPLAINT_TYPE_LABEL[a.complaintType as ComplaintType]}`,
    `Status: *${STATUS_LABEL[a.status as ComplaintStatus]}*`,
    `Diterima: ${a.receivedAt.toLocaleString('id-ID')}`,
    a.completedAt ? `Selesai: ${a.completedAt.toLocaleString('id-ID')}` : null,
    a.followUpNote ? `Catatan: ${a.followUpNote}` : null,
  ].filter(Boolean) as string[];
  const photo = (a.photos ?? []).find((p: any) => p.photoType === 'FOTO_SELESAI' && p.isActive);
  if (photo) lines.push(`Dokumentasi: ${photo.fileUrl}`);
  return lines.join('\n');
}

async function renderBranchList() {
  const branches = await prisma.branch.findMany({ where: { isActive: true }, orderBy: { code: 'asc' } });
  return branches.map((b) => `${b.code}: ${b.name}`).join('\n');
}

async function pickBranchByText(text: string) {
  const t = text.trim().toLowerCase();
  if (t === 'list' || t === 'daftar') return null;
  const branches = await prisma.branch.findMany({ where: { isActive: true } });
  return (
    branches.find((b) => b.code.toLowerCase() === t) ??
    branches.find((b) => b.name.toLowerCase() === t) ??
    branches.find((b) => b.name.toLowerCase().includes(t)) ??
    null
  );
}

function pickComplaintTypeByText(text: string): ComplaintType | null {
  const t = text.trim().toUpperCase();
  if (COMPLAINT_KEYS.includes(t as ComplaintType)) return t as ComplaintType;
  const idx = parseInt(t, 10);
  if (!Number.isNaN(idx) && idx >= 1 && idx <= COMPLAINT_KEYS.length) return COMPLAINT_KEYS[idx - 1];
  for (const k of COMPLAINT_KEYS) if (text.toUpperCase().includes(k)) return k;
  return null;
}

function pickStatusByText(text: string): ComplaintStatus | null {
  const t = text.trim().toUpperCase();
  if (STATUS_KEYS.includes(t as ComplaintStatus)) return t as ComplaintStatus;
  const idx = parseInt(t, 10);
  if (!Number.isNaN(idx) && idx >= 1 && idx <= STATUS_KEYS.length) return STATUS_KEYS[idx - 1];
  return null;
}

// ============================================================================
// PETUGAS / CABANG
// ============================================================================
async function handlePetugas(phone: string, msg: string, lower: string, sess: any, user: any) {
  const data: any = sess.data?.draft ?? {};

  switch (sess.state) {
    case 'PETUGAS_MENU': {
      if (lower === '1') return showAduanCabangSaya(phone, user.branchId);
      if (lower === '2') {
        await setSession(phone, 'PETUGAS_UPDATE_TICKET');
        return sendText(phone, 'Masukkan *ID Tiket* yang akan di-update.');
      }
      if (lower === '3') {
        await setSession(phone, 'PETUGAS_FOTO_TICKET');
        return sendText(phone, 'Masukkan *ID Tiket* untuk upload foto bukti.\nFoto harap diunggah via dashboard /dashboard/dokumentasi karena WhatsApp media inbound belum tersedia.');
      }
      if (lower === '4') return sendText(phone, petugasMenu(user.name));
      return sendText(phone, 'Pilihan tidak dikenali.\n' + petugasMenu(user.name));
    }
    case 'PETUGAS_UPDATE_TICKET': {
      const ticket = msg.trim().toUpperCase();
      const a = await findAduanByTicket(ticket);
      if (!a) return sendText(phone, `Tiket *${ticket}* tidak ditemukan.`);
      if (a.branchId !== user.branchId && user.role !== 'CABANG') return sendText(phone, 'Tiket bukan milik cabang Anda.');
      data.ticketId = a.ticketId;
      await setSession(phone, 'PETUGAS_UPDATE_STATUS', { draft: data });
      return sendText(phone,
        `Tiket *${a.ticketId}* (${STATUS_LABEL[a.status as ComplaintStatus]}).\n` +
        `Pilih *Status Baru*:\n` +
        STATUS_KEYS.map((s, i) => `${i + 1}. ${STATUS_LABEL[s]} (${s})`).join('\n'));
    }
    case 'PETUGAS_UPDATE_STATUS': {
      const status = pickStatusByText(msg);
      if (!status) return sendText(phone, 'Status tidak dikenali. Silakan kirim angka 1-5 atau nama status.');
      data.status = status;
      await setSession(phone, 'PETUGAS_UPDATE_NOTE', { draft: data });
      return sendText(phone, 'Tulis *catatan tindak lanjut* (atau "-" untuk kosong).');
    }
    case 'PETUGAS_UPDATE_NOTE': {
      const note = msg.trim() === '-' ? null : sanitizeText(msg, 4000);
      const updated = await updateAduan(data.ticketId, { status: data.status, followUpNote: note }, {
        id: user.id, name: user.name, source: 'WHATSAPP_PETUGAS',
      });
      await clearSession(phone);
      return sendText(phone,
        `Tiket *${updated.ticketId}* diupdate ke *${STATUS_LABEL[updated.status]}*.\n` +
        (note ? `Catatan: ${note}` : '') +
        `\nNotifikasi pelanggan akan dikirim bila masih dalam window 24 jam WhatsApp.`);
    }
    case 'PETUGAS_FOTO_TICKET': {
      const ticket = msg.trim().toUpperCase();
      const a = await findAduanByTicket(ticket);
      if (!a) return sendText(phone, `Tiket ${ticket} tidak ditemukan.`);
      await clearSession(phone);
      return sendText(phone,
        `Untuk tiket *${a.ticketId}*, silakan upload foto melalui dashboard:\n` +
        `${process.env.NEXTAUTH_URL ?? ''}/dashboard/aduan?q=${a.ticketId}\n\n` +
        `Inbound media WhatsApp akan diaktifkan pada fase berikutnya.`);
    }
  }
  return sendText(phone, petugasMenu(user.name));
}

async function showAduanCabangSaya(phone: string, branchId: string | null) {
  if (!branchId) return sendText(phone, 'Akun Anda belum terhubung ke cabang.');
  const list = await prisma.complaint.findMany({
    where: { branchId, status: { in: ['BARU', 'PROSES', 'DITUNDA'] } },
    include: { branch: true },
    orderBy: [{ priority: 'desc' }, { receivedAt: 'asc' }],
    take: 10,
  });
  if (list.length === 0) return sendText(phone, 'Tidak ada aduan aktif di cabang Anda.');
  const lines = list.map((c) =>
    `*${c.ticketId}* [${PRIORITY_LABEL[c.priority]}] ${STATUS_LABEL[c.status]}\n` +
    `${c.customerName} (${c.customerPhone}) - ${COMPLAINT_TYPE_LABEL[c.complaintType]}\n` +
    `${c.description.slice(0, 120)}`,
  );
  return sendText(phone, `*Aduan Aktif Cabang ${list[0].branch.name}*\n\n` + lines.join('\n\n'));
}

// ============================================================================
// ADMIN
// ============================================================================
async function handleAdmin(phone: string, msg: string, lower: string, sess: any, user: any) {
  switch (sess.state) {
    case 'ADMIN_MENU': {
      if (lower === '1') return showAllActive(phone);
      if (lower === '2') {
        await setSession(phone, 'ADMIN_PER_CABANG');
        const list = await renderBranchList();
        return sendText(phone, 'Kirim *kode cabang* untuk melihat aduannya.\n\n' + list);
      }
      if (lower === '3') {
        await setSession(phone, 'ADMIN_CARI_ID');
        return sendText(phone, 'Kirim *ID Tiket* yang dicari.');
      }
      if (lower === '4') return showRekapHariIni(phone);
      if (lower === '5') return showAnnouncements(phone);
      if (lower === '6') return sendText(phone, adminMenu(user.name));
      return sendText(phone, 'Pilihan tidak dikenali.\n' + adminMenu(user.name));
    }
    case 'ADMIN_PER_CABANG': {
      const branch = await pickBranchByText(msg);
      if (!branch) return sendText(phone, 'Cabang tidak dikenali.');
      const list = await prisma.complaint.findMany({
        where: { branchId: branch.id, status: { in: ['BARU', 'PROSES', 'DITUNDA'] } },
        include: { branch: true },
        orderBy: { receivedAt: 'desc' },
        take: 10,
      });
      await clearSession(phone);
      if (list.length === 0) return sendText(phone, `Tidak ada aduan aktif di ${branch.name}.`);
      return sendText(phone, `*Aduan Aktif ${branch.name}*\n\n` +
        list.map((c) => `${c.ticketId} · ${STATUS_LABEL[c.status]} · ${c.customerName}`).join('\n'));
    }
    case 'ADMIN_CARI_ID': {
      const a = await findAduanByTicket(msg.trim());
      await clearSession(phone);
      if (!a) return sendText(phone, 'Tiket tidak ditemukan.');
      return sendText(phone,
        `*${a.ticketId}*\n` +
        `Cabang: ${a.branch.name}\n` +
        `Pelanggan: ${a.customerName} (${a.customerPhone})\n` +
        `Status: ${STATUS_LABEL[a.status]} · Prioritas: ${PRIORITY_LABEL[a.priority]}\n` +
        `Jenis: ${COMPLAINT_TYPE_LABEL[a.complaintType]}\n` +
        `Diterima: ${a.receivedAt.toLocaleString('id-ID')}\n` +
        (a.followUpNote ? `Catatan: ${a.followUpNote}` : ''));
    }
  }
  return sendText(phone, adminMenu(user.name));
}

async function showAllActive(phone: string) {
  const list = await prisma.complaint.findMany({
    where: { status: { in: ['BARU', 'PROSES', 'DITUNDA'] } },
    include: { branch: true },
    orderBy: [{ priority: 'desc' }, { receivedAt: 'asc' }],
    take: 10,
  });
  if (list.length === 0) return sendText(phone, 'Tidak ada aduan aktif saat ini.');
  return sendText(phone, '*Aduan Aktif (10 Teratas)*\n\n' +
    list.map((c) => `${c.ticketId} · ${c.branch.code} · ${PRIORITY_LABEL[c.priority]} · ${STATUS_LABEL[c.status]}\n${c.customerName}`).join('\n\n'));
}

async function showRekapHariIni(phone: string) {
  const r = await buildRingkasan();
  return sendText(phone,
    `*Rekap Hari Ini*\n` +
    `Aduan hari ini: ${r.totals.aduanHariIni}\n` +
    `Aduan bulan ini: ${r.totals.aduanBulanIni}\n` +
    `Aktif: ${r.totals.aktif} (lewat SLA: ${r.totals.aktifLewatSla})\n` +
    `Selesai: ${r.totals.selesai} (telat SLA: ${r.totals.selesaiTerlambatSla})\n` +
    `Efektivitas: ${r.efektivitas.persenSelesai}% selesai, ${r.efektivitas.persenSlaTepat}% SLA tepat.`);
}

async function showAnnouncements(phone: string) {
  const list = await prisma.announcement.findMany({
    where: { status: 'AKTIF' },
    orderBy: { startAt: 'desc' },
    take: 5,
  });
  if (list.length === 0) return sendText(phone, 'Belum ada pengumuman aktif. Pengumuman dapat dibuat oleh admin pusat melalui dashboard.');
  return sendText(phone, '*Pengumuman Aktif*\n\n' + list.map((a) => `*${a.title}*\n${a.content}`).join('\n\n'));
}

// ============================================================================
// DIREKSI
// ============================================================================
async function handleDireksi(phone: string, msg: string, lower: string, sess: any, user: any) {
  if (sess.state === 'DIREKSI_AI') {
    if (lower === 'selesai') {
      await clearSession(phone);
      return sendText(phone, 'Sesi Tiara AI ditutup. Ketik *menu* untuk kembali.');
    }
    return askTiaraConversational(phone, msg, sess, user.name);
  }

  if (sess.state === 'DIREKSI_MENU') {
    const r = await buildRingkasan();
    if (lower === '1') return sendText(phone,
      `*Ringkasan Layanan*\n` +
      `Total bulan ini: ${r.totals.totalAduan}\n` +
      `Aktif: ${r.totals.aktif} | Selesai: ${r.totals.selesai}\n` +
      `Aktif lewat SLA: ${r.totals.aktifLewatSla}\n` +
      `Selesai telat SLA: ${r.totals.selesaiTerlambatSla}\n` +
      `Efektivitas: ${r.efektivitas.persenSelesai}% selesai, ${r.efektivitas.persenSlaTepat}% SLA tepat.`);
    if (lower === '2') {
      if (r.cabangPerluPerhatian.length === 0) return sendText(phone, 'Tidak ada cabang yang masuk indikator perlu perhatian.');
      return sendText(phone, '*Cabang Perlu Perhatian*\n\n' +
        r.cabangPerluPerhatian.map((c) => `*${c.branchName}* (${c.branchCode}) - skor ${c.score}\n${c.alasan}`).join('\n\n') +
        `\n\n_Indikator evaluasi manajemen, bukan keputusan personalia._`);
    }
    if (lower === '3') {
      if (r.daftarLewatSla.length === 0) return sendText(phone, 'Tidak ada aduan lewat / telat SLA saat ini.');
      return sendText(phone, '*Aduan Lewat SLA*\n\n' +
        r.daftarLewatSla.slice(0, 10).map((d) =>
          `${d.ticketId} · ${d.branchCode} · ${d.status} · telat ${d.overdueHours}j\n${d.customerName}`).join('\n\n'));
    }
    if (lower === '4') {
      return sendText(phone, '*Analisis Cabang (Top 5)*\n\n' +
        r.perCabang.slice(0, 5).map((c) =>
          `*${c.branchName}* (${c.branchCode})\n` +
          `Total ${c.total} · Aktif ${c.aktif} · Selesai ${c.selesai}\n` +
          `Lewat SLA ${c.aktifLewatSla} · Selesai telat ${c.selesaiTerlambatSla} · Skor ${c.score}`).join('\n\n'));
    }
    if (lower === '5') {
      await setSession(phone, 'DIREKSI_AI', { ai: { history: [] } });
      return sendText(phone,
        '*Tanya Tiara AI*\nKirim pertanyaan Anda. Saya bisa diajak diskusi berkali-kali.\n' +
        'Ketik *selesai* untuk menutup sesi, *lanjut* untuk meminta sambungan jawaban sebelumnya.');
    }
    return sendText(phone, direksiMenu(user.name));
  }
  return sendText(phone, direksiMenu(user.name));
}

async function askTiaraConversational(phone: string, msg: string, sess: any, userName: string) {
  const ai = sess.data?.ai ?? { history: [] as { role: 'user' | 'model'; text: string }[] };
  const lower = msg.trim().toLowerCase();

  // "lanjut" memunculkan sambungan jawaban panjang yang sebelumnya disimpan
  if (lower === 'lanjut' && ai.lastFull) {
    const next = ai.lastFull.slice(900);
    const part = next.slice(0, 900);
    const rest = next.slice(900);
    await setSession(phone, 'DIREKSI_AI', {
      ai: { ...ai, lastFull: rest ? `__padded__${rest}` : undefined },
    });
    if (!part) return sendText(phone, 'Tidak ada sambungan tersisa. Silakan ajukan pertanyaan baru.');
    return sendText(phone, part + (rest ? '\n\n_ketik *lanjut* untuk sambungan_' : ''));
  }

  const ringkasan = await buildRingkasan();

  if (!geminiAvailable()) {
    const text = toWhatsAppText(
      `Mode fallback (Gemini belum aktif).\n` +
      `Ringkasan: total ${ringkasan.totals.totalAduan}, aktif ${ringkasan.totals.aktif}, lewat SLA ${ringkasan.totals.aktifLewatSla}, selesai ${ringkasan.totals.selesai}.\n` +
      (ringkasan.cabangPerluPerhatian[0]
        ? `Cabang prioritas: *${ringkasan.cabangPerluPerhatian[0].branchName}* (skor ${ringkasan.cabangPerluPerhatian[0].score}).\n`
        : '') +
      `Efektivitas penyelesaian ${ringkasan.efektivitas.persenSelesai}%, SLA tepat ${ringkasan.efektivitas.persenSlaTepat}%.`,
    );
    await prisma.aiLog.create({
      data: { phone, userName, feature: 'DIREKSI_WA', question: msg, status: 'FALLBACK', answerSummary: text.slice(0, 800) },
    }).catch(() => {});
    return sendText(phone, text);
  }

  const r = await askTiaraDireksi(msg, ringkasan, ai.history);
  await prisma.aiLog.create({
    data: {
      phone, userName, feature: 'DIREKSI_WA',
      question: msg, model: r.model,
      status: r.ok ? 'OK' : 'ERROR',
      answerSummary: (r.text ?? '').slice(0, 800),
      rawError: r.error?.slice(0, 800) ?? null,
    },
  }).catch(() => {});

  if (!r.ok) {
    return sendText(phone,
      'Maaf, Tiara AI sedang tidak tersedia. Saya sajikan ringkasan numerik:\n' +
      `Total ${ringkasan.totals.totalAduan} · Aktif ${ringkasan.totals.aktif} · Lewat SLA ${ringkasan.totals.aktifLewatSla}.`);
  }

  // simpan history & potong ke 900 karakter agar pas WhatsApp
  const text = r.text ?? '';
  const head = text.slice(0, 900);
  const rest = text.slice(900);
  const newHistory = [...ai.history, { role: 'user', text: msg }, { role: 'model', text: head }].slice(-12);
  await setSession(phone, 'DIREKSI_AI', { ai: { history: newHistory, lastFull: rest || undefined } });
  return sendText(phone, head + (rest ? '\n\n_ketik *lanjut* untuk sambungan, *selesai* untuk menutup_' : ''));
}
