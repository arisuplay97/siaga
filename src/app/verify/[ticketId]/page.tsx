import { findAduanByTicket } from '@/lib/aduan-service';
import { COMPLAINT_TYPE_LABEL, PRIORITY_LABEL, STATUS_LABEL } from '@/types/aduan';
import { formatDateID } from '@/lib/utils';
import { CheckCircle2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function VerifyPage({ params }: { params: { ticketId: string } }) {
  const ticket = decodeURIComponent(params.ticketId);
  const a = await findAduanByTicket(ticket);

  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-sky-50 p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-2xl border bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Dokumen Terverifikasi & Sah</p>
              <h1 className="text-2xl font-semibold">SIAGA TIARA</h1>
              <p className="text-sm text-muted-foreground">PERUMDAM Tirta Ardhia Rinjani · Kabupaten Lombok Tengah</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Dibuat oleh Tim IT Sekretariat Perusahaan.</p>
        </div>

        {!a ? (
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-muted-foreground">
              Tiket <strong>{ticket}</strong> tidak ditemukan. Pastikan kode tiket benar.
            </p>
          </div>
        ) : (
          <>
            <div className="rounded-xl border bg-white p-6 shadow-sm">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Tiket</p>
              <h2 className="font-mono text-2xl font-semibold">{a.ticketId}</h2>
              <dl className="mt-4 grid gap-3 text-sm md:grid-cols-2">
                <Row label="Cabang" value={`${a.branch.name} (${a.branch.code})`} />
                <Row label="Wilayah" value={a.region ?? '-'} />
                <Row label="Pelanggan" value={a.customerName} />
                <Row label="No HP" value={a.customerPhone} />
                <Row label="No Pelanggan" value={a.customerNumber ?? '-'} />
                <Row label="Jenis Gangguan" value={COMPLAINT_TYPE_LABEL[a.complaintType]} />
                <Row label="Prioritas" value={PRIORITY_LABEL[a.priority]} />
                <Row label="Status" value={STATUS_LABEL[a.status]} />
                <Row label="Diterima" value={formatDateID(a.receivedAt)} />
                <Row label="Selesai" value={formatDateID(a.completedAt)} />
              </dl>
              <div className="mt-4">
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Keluhan</p>
                <p className="text-sm">{a.description}</p>
              </div>
              {a.locationDetail && (
                <div className="mt-3">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Lokasi</p>
                  <p className="text-sm">{a.locationDetail}</p>
                </div>
              )}
              {a.followUpNote && (
                <div className="mt-3">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Catatan</p>
                  <p className="text-sm">{a.followUpNote}</p>
                </div>
              )}
            </div>

            {a.photos.length > 0 && (
              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <p className="mb-3 text-xs uppercase tracking-widest text-muted-foreground">Dokumentasi</p>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {a.photos.map((p) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <a key={p.id} href={p.fileUrl} target="_blank" rel="noreferrer">
                      <img src={p.mediaUrl ?? p.fileUrl} alt={p.photoType} className="h-32 w-full rounded border object-cover" />
                      <p className="mt-1 text-center text-[10px] uppercase tracking-wider text-muted-foreground">{p.photoType}</p>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <p className="text-center text-xs text-muted-foreground">
              Verifikasi otomatis berdasarkan rekaman SIAGA TIARA. Tidak diperlukan tanda tangan basah untuk validitas digital.
            </p>
          </>
        )}
      </div>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-widest text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
