# SIAGA TIARA

Sistem Informasi Aduan Gangguan Air **PERUMDAM Tirta Ardhia Rinjani** Kabupaten Lombok Tengah.
Migrasi dari Google Apps Script + Google Sheets ke web modern berbasis **Next.js + PostgreSQL**.

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + Shadcn-style UI
- PostgreSQL + Prisma ORM
- NextAuth Credentials provider (login admin/cabang/petugas/direksi)
- Google Drive (service account) untuk dokumentasi foto
- WhatsApp provider (default `KIRIMIN_ID`) via webhook
- Gemini API untuk Tiara AI (opsional, fallback aktif)
- Recharts untuk grafik

## Struktur

```
src/
  app/
    login/
    dashboard/                # /dashboard, /aduan, /cabang, /dokumentasi, /direksi
    verify/[ticketId]/        # halaman verifikasi dokumen
    api/
      auth/[...nextauth]/
      aduan/                  # CRUD aduan + export CSV/JSON
      dokumentasi/[ticketId]/ # upload foto Google Drive
      direksi/                # ringkasan + Tiara AI
      billing/                # cek tagihan
      webhook/whatsapp/       # webhook utama WA
  lib/                        # prisma, auth, whatsapp, gemini, billing, storage, sla, parser, security, logger, insight, wa-session, wa-menu, aduan-service
  components/                 # ui/, dashboard/, charts/
  types/                      # aduan.ts, whatsapp.ts, direksi.ts, next-auth.d.ts
prisma/
  schema.prisma
  seed.ts
```

## Setup

```bash
cp .env.example .env
# isi DATABASE_URL, NEXTAUTH_SECRET, dst.

npm install
npx prisma migrate dev --name init
npm run prisma:seed     # membuat 12 cabang resmi & super admin
npm run dev
```

Akun super admin default berasal dari `BOOTSTRAP_ADMIN_*` (lihat `.env.example`).
**Wajib diganti** sebelum produksi.

## Migrate Database

Development:
```bash
npm run prisma:migrate
```

Production:
```bash
npx prisma migrate deploy
```

## Deploy

### Vercel
1. Push repo ke GitHub.
2. Import ke Vercel.
3. Set env: `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `WHATSAPP_*`, `GEMINI_*`, `GOOGLE_*`, `BILLING_*`.
4. Build command: `npm run build` (otomatis menjalankan `prisma generate`).
5. Tambahkan post-deploy hook untuk `prisma migrate deploy` jika menggunakan database eksternal (Neon, Supabase, RDS).

### VPS / Docker
Gunakan PostgreSQL terpisah, jalankan:
```bash
npm ci
npm run build
npx prisma migrate deploy
npm start
```

## Konfigurasi WhatsApp Webhook

- Endpoint: `POST /api/webhook/whatsapp`
- Mendukung payload provider yang berisi `phone_number`/`from` dan `message`/`text`.
- Tambahkan `WHATSAPP_WEBHOOK_SECRET` untuk verifikasi HMAC SHA256 melalui header `x-signature`.
- Outbound (text/media) memakai endpoint provider `WHATSAPP_API_ENDPOINT` dengan payload:
```json
{ "phone_number": "62xxx", "channel": "whatsapp", "message_type": "text|media", "message": "...", "media_url": "...", "caption": "..." }
```

## Fallback

- **Gemini tidak aktif** (`GEMINI_API_KEY` kosong): Tiara AI tetap menjawab dengan ringkasan numerik dari `lib/insight.ts`. Aduan Cepat memakai parser regex (`lib/parser.ts`).
- **WhatsApp media gagal**: `lib/whatsapp.ts` `sendMediaWithFallback` otomatis fallback ke pesan teks dengan tautan Drive.
- **Storage tidak terkonfigurasi**: upload dokumentasi mengembalikan error `STORAGE_NOT_CONFIGURED`. Atur `GOOGLE_DRIVE_FOLDER_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY` (newline diganti `\n`).
- **Billing API tidak terkonfigurasi**: cek tagihan mengembalikan `NO_PEL_TIDAK_DITEMUKAN`/`GAGAL` tanpa membongkar token.

## SLA

| Prioritas | SLA |
|-----------|-----|
| RENDAH    | 24 jam |
| SEDANG    | 8 jam  |
| TINGGI    | 4 jam  |
| DARURAT   | 2 jam  |

- Aktif lewat SLA: `now > receivedAt + slaHours` saat status BARU/PROSES/DITUNDA.
- Selesai telat SLA: `completedAt > receivedAt + slaHours`.
- Tidak ditampilkan ke pelanggan.

## Skor "Cabang Perlu Perhatian"

```
score = total + aktif*2 + aktifLewatSla*4 + selesaiTerlambatSla*2 + ditunda*2 + (tinggi+darurat)*2
```

## Keamanan

- Semua secret hanya di server (`process.env.*`), tidak diekspos ke browser.
- RBAC pada middleware dan route handler.
- Validasi input dengan Zod.
- Rate limit pada webhook WhatsApp & endpoint billing.
- Verifikasi signature webhook (HMAC SHA256) bila secret diset.
- Password hash bcrypt, audit log perubahan status (`complaint_status_logs`).

## Catatan Migrasi dari Sistem Lama

- Tidak ada Google Apps Script & Google Sheet sebagai database utama.
- Tabel utama: `complaints`, `complaint_status_logs`, `complaint_photos`, `whatsapp_logs`, `whatsapp_sessions`, `announcements`, `ai_logs`, `billing_logs`.
- `ticketId` format `KODECABANG-6KARAKTER` (alfanumerik, tanpa nomor urut tanggal).
- Login dashboard *opsional secara konsep*; selama uji coba, sistem lama bisa berjalan paralel.

## Author

Dibuat oleh Tim IT Sekretariat Perusahaan PERUMDAM Tirta Ardhia Rinjani.
