import { findAduanByTicket } from '@/lib/aduan-service';
import { COMPLAINT_TYPE_LABEL } from '@/types/aduan';
import { formatDateID } from '@/lib/utils';
import { ShieldCheck, Search } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { StatusBadge, PriorityBadge } from '@/components/brand/StatusBadge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function VerifyPage({ params }: { params: { ticketId: string } }) {
  const ticket = decodeURIComponent(params.ticketId);
  const a = await findAduanByTicket(ticket);

  return (
    <main className="min-h-screen gradient-soft">
      {/* Top bar */}
      <header className="border-b bg-background/70 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <Logo />
          <Button asChild variant="outline" size="sm">
            <Link href="/">Kembali ke Beranda</Link>
          </Button>
        </div>
      </header>

      <section className="container max-w-3xl space-y-6 py-12">
        {/* Certificate header */}
        <div className="relative overflow-hidden rounded-2xl border bg-card p-8 shadow-card">
          <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-100" />
          <div className="absolute -left-24 -bottom-24 h-56 w-56 rounded-full bg-sky-100" />
          <div className="relative flex flex-col items-start gap-4 md:flex-row md:items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-200">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
                Dokumen Terverifikasi &amp; Sah
              </p>
              <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">SIAGA TIARA</h1>
              <p className="text-sm text-muted-foreground">
                PERUMDAM Tirta Ardhia Rinjani · Kabupaten Lombok Tengah
              </p>
              <p className="text-xs text-muted-foreground">Dibuat oleh Tim IT Sekretariat Perusahaan.</p>
            </div>
          </div>
        </div>

        {!a ? (
          <div className="rounded-2xl border bg-card p-8 text-center shadow-card">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Search className="h-5 w-5" />
            </div>
            <p className="font-medium">
              Tiket <span className="font-mono">{ticket}</span> tidak ditemukan
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Pastikan kode tiket benar atau hubungi cabang terkait untuk verifikasi manual.
            </p>
          </div>
        ) : (
          <>
            {/* Ticket detail card */}
            <div className="rounded-2xl border bg-card p-8 shadow-card">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs uppercase tracking-widest text-muted-foreground">No. Tiket</p>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <h2 className="font-mono text-2xl font-bold tracking-tight">{a.ticketId}</h2>
                <StatusBadge status={a.status} />
                <PriorityBadge priority={a.priority} />
              </div>

              <dl className="mt-6 grid gap-4 text-sm md:grid-cols-2">
                <Row label="Cabang" value={`${a.branch.name} (${a.branch.code})`} />
                <Row label="Wilayah" value={a.region ?? '-'} />
                <Row label="Pelanggan" value={a.customerName} />
                <Row label="No HP" value={a.customerPhone} />
                <Row label="No Pelanggan" value={a.customerNumber ?? '-'} />
                <Row label="Jenis Gangguan" value={COMPLAINT_TYPE_LABEL[a.complaintType]} />
                <Row label="Diterima" value={formatDateID(a.receivedAt)} />
                <Row label="Selesai" value={formatDateID(a.completedAt)} />
              </dl>

              <Section title="Keluhan">{a.description}</Section>
              {a.locationDetail && <Section title="Lokasi">{a.locationDetail}</Section>}
              {a.followUpNote && <Section title="Catatan">{a.followUpNote}</Section>}
            </div>

            {a.photos.length > 0 && (
              <div className="rounded-2xl border bg-card p-6 shadow-card">
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Dokumentasi
                </p>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {a.photos.map((p) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <a key={p.id} href={p.fileUrl} target="_blank" rel="noreferrer" className="group">
                      <div className="overflow-hidden rounded-xl border">
                        <img
                          src={p.mediaUrl ?? p.fileUrl}
                          alt={p.photoType}
                          className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
                        />
                      </div>
                      <p className="mt-1 text-center text-[10px] uppercase tracking-wider text-muted-foreground">
                        {p.photoType.replace('FOTO_', '')}
                      </p>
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
      </section>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{title}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm">{children}</p>
    </div>
  );
}
