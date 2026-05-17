/**
 * Server-side aggregator: hitung ringkasan SIAGA untuk dashboard, direksi, dan Tiara AI.
 * Tiara AI hanya menerima ringkasan ini, tidak boleh akses DB mentah.
 */
import { prisma } from './prisma';
import { dueAt, isActiveOverdue, isCompletedLate } from './sla';
import type { Complaint, ComplaintStatus, Priority } from '@prisma/client';

export type Range = { from: Date; to: Date };

export function todayRange(): Range {
  const to = new Date();
  const from = new Date(to.getFullYear(), to.getMonth(), to.getDate(), 0, 0, 0, 0);
  return { from, to };
}
export function monthRange(): Range {
  const to = new Date();
  const from = new Date(to.getFullYear(), to.getMonth(), 1);
  return { from, to };
}

export type Ringkasan = {
  periode: { dariISO: string; sampaiISO: string };
  totals: {
    totalAduan: number;
    aduanHariIni: number;
    aduanBulanIni: number;
    aktif: number;
    selesai: number;
    aktifLewatSla: number;
    selesaiTerlambatSla: number;
    selesaiTepatSla: number;
    ditunda: number;
    batal: number;
  };
  efektivitas: {
    persenSelesai: number;
    persenSlaTepat: number;
  };
  perCabang: Array<{
    branchCode: string;
    branchName: string;
    total: number;
    aktif: number;
    selesai: number;
    aktifLewatSla: number;
    selesaiTerlambatSla: number;
    score: number;
  }>;
  cabangPerluPerhatian: Array<{
    branchCode: string;
    branchName: string;
    score: number;
    alasan: string;
  }>;
  gangguanDominan: Array<{ jenis: string; jumlah: number }>;
  wilayahDominan: Array<{ wilayah: string; jumlah: number }>;
  trend7Hari: Array<{ tanggal: string; jumlah: number }>;
  daftarLewatSla: Array<{
    ticketId: string;
    branchCode: string;
    customerName: string;
    customerPhone: string;
    status: ComplaintStatus;
    priority: Priority;
    receivedAt: string;
    dueAt: string;
    overdueHours: number;
  }>;
};

export async function buildRingkasan(opts?: { branchId?: string | null }): Promise<Ringkasan> {
  const today = todayRange();
  const month = monthRange();
  const now = new Date();
  const baseWhere = opts?.branchId ? { branchId: opts.branchId } : {};

  const [allMonth, allActive, allCompleted, branches] = await Promise.all([
    prisma.complaint.findMany({
      where: { ...baseWhere, receivedAt: { gte: month.from } },
      include: { branch: true },
      orderBy: { receivedAt: 'desc' },
    }),
    prisma.complaint.findMany({
      where: { ...baseWhere, status: { in: ['BARU', 'PROSES', 'DITUNDA'] } },
      include: { branch: true },
    }),
    prisma.complaint.findMany({
      where: { ...baseWhere, status: 'SELESAI', completedAt: { gte: month.from } },
      include: { branch: true },
    }),
    prisma.branch.findMany({ where: { isActive: true }, orderBy: { code: 'asc' } }),
  ]);

  const all = [...allMonth, ...allActive, ...allCompleted];
  const seen = new Set<string>();
  const dedup = all.filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)));

  const totalAduan = dedup.length;
  const aduanHariIni = dedup.filter((c) => c.receivedAt >= today.from).length;
  const aduanBulanIni = dedup.filter((c) => c.receivedAt >= month.from).length;
  const aktif = dedup.filter((c) => ['BARU', 'PROSES', 'DITUNDA'].includes(c.status)).length;
  const selesai = dedup.filter((c) => c.status === 'SELESAI').length;
  const ditunda = dedup.filter((c) => c.status === 'DITUNDA').length;
  const batal = dedup.filter((c) => c.status === 'BATAL').length;

  const aktifLewatSla = dedup.filter((c) => isActiveOverdue(c)).length;
  const selesaiTerlambatSla = dedup.filter((c) => isCompletedLate(c)).length;
  const selesaiTepatSla = selesai - selesaiTerlambatSla;

  const persenSelesai = totalAduan ? Math.round((selesai / totalAduan) * 1000) / 10 : 0;
  const persenSlaTepat = selesai ? Math.round((selesaiTepatSla / selesai) * 1000) / 10 : 0;

  // per cabang
  const perCabang = branches
    .map((b) => {
      const list = dedup.filter((c) => c.branchId === b.id);
      const cTotal = list.length;
      const cAktif = list.filter((c) => ['BARU', 'PROSES', 'DITUNDA'].includes(c.status)).length;
      const cSelesai = list.filter((c) => c.status === 'SELESAI').length;
      const cAktifLewat = list.filter((c) => isActiveOverdue(c)).length;
      const cSelesaiLate = list.filter((c) => isCompletedLate(c)).length;
      const cDitunda = list.filter((c) => c.status === 'DITUNDA').length;
      const cTinggi = list.filter((c) => c.priority === 'TINGGI' || c.priority === 'DARURAT').length;
      const score =
        cTotal + cAktif * 2 + cAktifLewat * 4 + cSelesaiLate * 2 + cDitunda * 2 + cTinggi * 2;
      return {
        branchCode: b.code,
        branchName: b.name,
        total: cTotal,
        aktif: cAktif,
        selesai: cSelesai,
        aktifLewatSla: cAktifLewat,
        selesaiTerlambatSla: cSelesaiLate,
        score,
      };
    })
    .sort((a, b) => b.score - a.score);

  const cabangPerluPerhatian = perCabang
    .filter((c) => c.score > 0)
    .slice(0, 5)
    .map((c) => ({
      branchCode: c.branchCode,
      branchName: c.branchName,
      score: c.score,
      alasan:
        c.aktifLewatSla > 0
          ? `${c.aktifLewatSla} aduan lewat SLA, ${c.aktif} aktif`
          : `${c.aktif} aktif, ${c.selesaiTerlambatSla} selesai terlambat`,
    }));

  // gangguan dominan
  const gangguanMap = new Map<string, number>();
  dedup.forEach((c) => gangguanMap.set(c.complaintType, (gangguanMap.get(c.complaintType) ?? 0) + 1));
  const gangguanDominan = [...gangguanMap.entries()]
    .map(([jenis, jumlah]) => ({ jenis, jumlah }))
    .sort((a, b) => b.jumlah - a.jumlah)
    .slice(0, 5);

  // wilayah dominan
  const wilayahMap = new Map<string, number>();
  dedup.forEach((c) => {
    const w = (c.region ?? '').trim() || '(Tidak Diisi)';
    wilayahMap.set(w, (wilayahMap.get(w) ?? 0) + 1);
  });
  const wilayahDominan = [...wilayahMap.entries()]
    .map(([wilayah, jumlah]) => ({ wilayah, jumlah }))
    .sort((a, b) => b.jumlah - a.jumlah)
    .slice(0, 5);

  // trend 7 hari
  const trend7Hari: Array<{ tanggal: string; jumlah: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const next = new Date(d.getTime() + 24 * 3_600_000);
    const jumlah = dedup.filter((c) => c.receivedAt >= d && c.receivedAt < next).length;
    trend7Hari.push({
      tanggal: d.toISOString().slice(0, 10),
      jumlah,
    });
  }

  // daftar aduan lewat SLA
  const daftarLewatSla = dedup
    .filter((c) => isActiveOverdue(c) || isCompletedLate(c))
    .slice(0, 30)
    .map((c) => {
      const due = dueAt(c.receivedAt, c.slaHours);
      const ref = c.completedAt ?? now;
      const overdueHours = Math.max(0, Math.round((ref.getTime() - due.getTime()) / 3_600_000));
      return {
        ticketId: c.ticketId,
        branchCode: c.branch.code,
        customerName: c.customerName,
        customerPhone: c.customerPhone,
        status: c.status,
        priority: c.priority,
        receivedAt: c.receivedAt.toISOString(),
        dueAt: due.toISOString(),
        overdueHours,
      };
    });

  return {
    periode: { dariISO: month.from.toISOString(), sampaiISO: month.to.toISOString() },
    totals: {
      totalAduan,
      aduanHariIni,
      aduanBulanIni,
      aktif,
      selesai,
      aktifLewatSla,
      selesaiTerlambatSla,
      selesaiTepatSla,
      ditunda,
      batal,
    },
    efektivitas: { persenSelesai, persenSlaTepat },
    perCabang,
    cabangPerluPerhatian,
    gangguanDominan,
    wilayahDominan,
    trend7Hari,
    daftarLewatSla,
  };
}
