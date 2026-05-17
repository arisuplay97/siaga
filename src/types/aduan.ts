import type {
  Complaint,
  ComplaintPhoto,
  ComplaintStatus,
  ComplaintType,
  ComplaintSource,
  Priority,
} from '@prisma/client';

export type AduanWithBranch = Complaint & {
  branch: { id: string; name: string; code: string };
  photos?: ComplaintPhoto[];
};

export type AduanInput = {
  branchCode: string;
  region?: string | null;
  customerNumber?: string | null;
  customerName: string;
  customerPhone: string;
  complaintType: ComplaintType;
  priority: Priority;
  description: string;
  locationDetail?: string | null;
  mapsLink?: string | null;
  source?: ComplaintSource;
};

export type AduanUpdateInput = {
  status?: ComplaintStatus;
  priority?: Priority;
  assignedUnit?: string | null;
  followUpNote?: string | null;
};

export const STATUS_LABEL: Record<ComplaintStatus, string> = {
  BARU: 'Baru',
  PROSES: 'Diproses',
  SELESAI: 'Selesai',
  DITUNDA: 'Ditunda',
  BATAL: 'Batal',
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  RENDAH: 'Rendah',
  SEDANG: 'Sedang',
  TINGGI: 'Tinggi',
  DARURAT: 'Darurat',
};

export const COMPLAINT_TYPE_LABEL: Record<ComplaintType, string> = {
  AIR_MATI: 'Air Mati',
  TEKANAN_RENDAH: 'Tekanan Rendah',
  AIR_KERUH: 'Air Keruh',
  PIPA_BOCOR: 'Pipa Bocor',
  METER_BERMASALAH: 'Meter Bermasalah',
  TAGIHAN: 'Tagihan',
  SAMBUNGAN_BARU: 'Sambungan Baru',
  LAINNYA: 'Lainnya',
};
