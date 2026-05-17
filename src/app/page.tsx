import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-sky-50 to-white">
      <section className="container max-w-5xl py-16">
        <div className="rounded-2xl border bg-white p-10 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-siaga">
            PERUMDAM Tirta Ardhia Rinjani · Kabupaten Lombok Tengah
          </p>
          <h1 className="mt-2 text-4xl font-bold leading-tight text-slate-800">
            SIAGA TIARA
          </h1>
          <p className="mt-1 text-lg text-slate-600">
            Sistem Informasi Aduan Gangguan Air berbasis web dan WhatsApp.
          </p>
          <p className="mt-4 max-w-3xl text-sm text-slate-500">
            Pelanggan dapat mengirim aduan melalui WhatsApp resmi PERUMDAM. Petugas dan cabang
            menindaklanjuti melalui dashboard, lengkap dengan SLA, dokumentasi foto, dan rekap.
            Direksi memantau performa layanan melalui Executive Insight & Tiara AI.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/login">Login Dashboard</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/verify/CONTOH-XXXXXX">Verifikasi Dokumen</Link>
            </Button>
          </div>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <FeatureCard title="Aduan Web & WhatsApp" body="Pelanggan dapat membuat aduan melalui web atau WhatsApp pelanggan. Petugas mendapat notifikasi otomatis." />
          <FeatureCard title="SLA & Dokumentasi" body="Setiap aduan punya SLA berdasarkan prioritas. Foto bukti tersimpan di Google Drive." />
          <FeatureCard title="Executive Insight + Tiara AI" body="Direksi memantau cabang perlu perhatian, efektivitas penyelesaian, dan SLA tepat waktu." />
        </div>

        <p className="mt-10 text-center text-xs text-slate-400">
          Dikelola oleh Tim IT Sekretariat Perusahaan PERUMDAM Tirta Ardhia Rinjani.
        </p>
      </section>
    </main>
  );
}

function FeatureCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <p className="mt-1 text-sm text-slate-500">{body}</p>
    </div>
  );
}
