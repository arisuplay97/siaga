export type WaIncoming = {
  phone: string;
  message: string;
  rawPayload: string;
};

export type WaState =
  | 'IDLE'
  | 'MAIN_MENU'
  // pelanggan
  | 'PEL_BUAT_ADUAN_CABANG'
  | 'PEL_BUAT_ADUAN_NAMA'
  | 'PEL_BUAT_ADUAN_NOPEL'
  | 'PEL_BUAT_ADUAN_JENIS'
  | 'PEL_BUAT_ADUAN_DESC'
  | 'PEL_BUAT_ADUAN_LOKASI'
  | 'PEL_BUAT_ADUAN_KONFIRMASI'
  | 'PEL_CEPAT_CABANG'
  | 'PEL_CEPAT_PESAN'
  | 'PEL_CEPAT_KONFIRMASI'
  | 'PEL_CEK_STATUS'
  | 'PEL_CEK_TAGIHAN'
  // petugas
  | 'PETUGAS_MENU'
  | 'PETUGAS_UPDATE_TICKET'
  | 'PETUGAS_UPDATE_STATUS'
  | 'PETUGAS_UPDATE_NOTE'
  | 'PETUGAS_FOTO_TICKET'
  // admin
  | 'ADMIN_MENU'
  | 'ADMIN_CARI_ID'
  | 'ADMIN_PER_CABANG'
  // direksi
  | 'DIREKSI_MENU'
  | 'DIREKSI_AI';

export type WaSessionData = {
  draft?: Record<string, unknown>;
  ai?: { history: { role: 'user' | 'model'; text: string }[]; lastFull?: string };
};
