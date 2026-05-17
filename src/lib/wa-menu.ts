import { COMPLAINT_TYPE_LABEL, PRIORITY_LABEL } from '@/types/aduan';

export const HELP_FOOTER =
  '\n\nKetik *menu* untuk kembali ke menu utama. Ketik *batal* untuk mengakhiri sesi.';

export function pelangganMenu(name?: string | null) {
  const greet = name ? `Halo *${name}*,` : 'Halo,';
  return (
    `${greet}\nSelamat datang di *SIAGA TIARA* - PERUMDAM Tirta Ardhia Rinjani Lombok Tengah.\n` +
    `Pilih layanan:\n` +
    `1. Buat Aduan Baru\n` +
    `2. Aduan Cepat\n` +
    `3. Cek Status Aduan\n` +
    `4. Riwayat Aduan\n` +
    `5. Cek Tagihan\n` +
    `6. Info Layanan\n` +
    `\nBalas dengan angka pilihan.`
  );
}

export function petugasMenu(name?: string | null) {
  return (
    `Halo *${name ?? 'Petugas'}*,\n*Menu Petugas SIAGA TIARA*\n` +
    `1. Daftar Aduan Cabang Saya\n` +
    `2. Update Status Aduan\n` +
    `3. Upload Foto Bukti\n` +
    `4. Menu Petugas (info)\n` +
    `\nBalas dengan angka pilihan.`
  );
}

export function adminMenu(name?: string | null) {
  return (
    `Halo *${name ?? 'Admin'}*,\n*Menu Admin SIAGA TIARA*\n` +
    `1. Semua Aduan Aktif\n` +
    `2. Aduan per Cabang\n` +
    `3. Cari Aduan by ID\n` +
    `4. Rekap Hari Ini\n` +
    `5. Kelola Pengumuman\n` +
    `6. Menu Admin (info)\n` +
    `\nBalas dengan angka pilihan.`
  );
}

export function direksiMenu(name?: string | null) {
  return (
    `Halo *${name ?? 'Direksi'}*,\n*Menu Direksi SIAGA TIARA*\n` +
    `1. Ringkasan Layanan\n` +
    `2. Cabang Perlu Perhatian\n` +
    `3. Aduan Lewat SLA\n` +
    `4. Analisis Cabang\n` +
    `5. Tanya Tiara AI\n` +
    `\nBalas dengan angka pilihan.`
  );
}

export function jenisGangguanList() {
  const items = Object.entries(COMPLAINT_TYPE_LABEL);
  return items.map(([k, v], i) => `${i + 1}. ${v} (${k})`).join('\n');
}

export function priorityList() {
  const items = Object.entries(PRIORITY_LABEL);
  return items.map(([k, v], i) => `${i + 1}. ${v} (${k})`).join('\n');
}
