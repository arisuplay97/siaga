/**
 * Billing PDAM client.
 * Endpoint umum (config-driven):
 *   GET ${BASE}/cekPelanggan?no=...
 *   GET ${BASE}/getTagihan?no=...
 *   GET ${BASE}/getTagihanDetail?no=...
 * Token disimpan di ENV; jangan tampilkan ke user.
 */
import { logger } from './logger';
import { prisma } from './prisma';

const BASE = process.env.BILLING_API_BASE_URL ?? '';
const TOKEN = process.env.BILLING_API_TOKEN ?? '';

export type BillingStatus = 'BELUM_LUNAS' | 'TIDAK_ADA_TAGIHAN_AKTIF' | 'NO_PEL_TIDAK_DITEMUKAN' | 'GAGAL';

export type BillingResult = {
  status: BillingStatus;
  customerNumber: string;
  customerName?: string;
  branchName?: string;
  alamat?: string;
  totalTagihan?: number;
  jumlahBulan?: number;
  detail?: { periode: string; nominal: number }[];
  message: string;
};

async function callJson(path: string): Promise<{ ok: boolean; status: number; data: any }> {
  if (!BASE || !TOKEN) return { ok: false, status: 0, data: { message: 'NOT_CONFIGURED' } };
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      cache: 'no-store',
    });
    const text = await res.text();
    let data: any;
    try { data = JSON.parse(text); } catch { data = { raw: text }; }
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    return { ok: false, status: 0, data: { message: String(e) } };
  }
}

function fmtRp(n: number) {
  return 'Rp ' + Math.round(n).toLocaleString('id-ID');
}

export async function cekTagihan(
  customerNumber: string,
  phone?: string,
): Promise<BillingResult> {
  const noPel = customerNumber.replace(/\D+/g, '');
  if (!noPel) {
    return {
      status: 'NO_PEL_TIDAK_DITEMUKAN',
      customerNumber,
      message: 'Nomor pelanggan tidak valid.',
    };
  }

  // 1. cek pelanggan
  const cek = await callJson(`/cekPelanggan?no=${encodeURIComponent(noPel)}`);
  if (!cek.ok || !cek.data?.found) {
    await prisma.billingLog
      .create({
        data: {
          customerNumber: noPel,
          phone: phone ?? null,
          status: 'NO_PEL_TIDAK_DITEMUKAN',
          responseSummary: 'Pelanggan tidak ditemukan.',
        },
      })
      .catch(() => {});
    return {
      status: 'NO_PEL_TIDAK_DITEMUKAN',
      customerNumber: noPel,
      message: `Nomor pelanggan ${noPel} tidak ditemukan.`,
    };
  }

  const cust = cek.data;

  // 2. tagihan
  const tag = await callJson(`/getTagihan?no=${encodeURIComponent(noPel)}`);
  const total = Number(tag.data?.total ?? 0);
  const jumlah = Number(tag.data?.jumlah_bulan ?? 0);

  if (!tag.ok || jumlah <= 0 || total <= 0) {
    const msg = `*Cek Tagihan*\nNo Pelanggan: ${noPel}\nNama: ${cust?.nama ?? '-'}\nStatus: *Tidak ada tagihan aktif*.`;
    await prisma.billingLog
      .create({
        data: {
          customerNumber: noPel,
          phone: phone ?? null,
          status: 'TIDAK_ADA_TAGIHAN_AKTIF',
          responseSummary: msg,
        },
      })
      .catch(() => {});
    return {
      status: 'TIDAK_ADA_TAGIHAN_AKTIF',
      customerNumber: noPel,
      customerName: cust?.nama,
      branchName: cust?.cabang,
      alamat: cust?.alamat,
      message: msg,
    };
  }

  // 3. detail
  const det = await callJson(`/getTagihanDetail?no=${encodeURIComponent(noPel)}`);
  const detail: { periode: string; nominal: number }[] = Array.isArray(det.data?.detail)
    ? det.data.detail.map((d: any) => ({ periode: String(d.periode ?? '-'), nominal: Number(d.nominal ?? 0) }))
    : [];

  const lines = [
    '*Cek Tagihan*',
    `No Pelanggan: ${noPel}`,
    `Nama: ${cust?.nama ?? '-'}`,
    cust?.cabang ? `Cabang: ${cust.cabang}` : null,
    cust?.alamat ? `Alamat: ${cust.alamat}` : null,
    `Status: *Belum Lunas*`,
    `Tunggakan: *${jumlah} bulan*`,
    `Total: *${fmtRp(total)}*`,
    detail.length ? '\n*Rincian:*\n' + detail.map((d) => `• ${d.periode}: ${fmtRp(d.nominal)}`).join('\n') : null,
    '\nMohon segera dilunasi melalui channel pembayaran resmi PERUMDAM.',
  ].filter(Boolean) as string[];

  const message = lines.join('\n');
  await prisma.billingLog
    .create({
      data: {
        customerNumber: noPel,
        phone: phone ?? null,
        status: 'BELUM_LUNAS',
        responseSummary: `${jumlah} bulan / ${total}`,
      },
    })
    .catch(() => {});

  return {
    status: 'BELUM_LUNAS',
    customerNumber: noPel,
    customerName: cust?.nama,
    branchName: cust?.cabang,
    alamat: cust?.alamat,
    totalTagihan: total,
    jumlahBulan: jumlah,
    detail,
    message,
  };
}
