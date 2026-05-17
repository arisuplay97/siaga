import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/brand/Logo';
import { Activity, FileSearch2, MessageCircle, Sparkles, ShieldCheck, ImageIcon, ArrowRight } from 'lucide-react';

export default function HomePage() {
  return (
    <main className="min-h-screen">
      {/* Topnav */}
      <header className="sticky top-0 z-30 border-b bg-background/70 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <Logo />
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/verify/CONTOH-XXXXXX">Verifikasi Dokumen</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/login">Login Dashboard</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 gradient-soft" />
        <div className="container grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Sistem aduan terintegrasi WhatsApp + Web
            </span>
            <h1 className="font-display text-balance text-4xl font-bold leading-[1.05] tracking-tight md:text-5xl lg:text-6xl">
              Layanan aduan gangguan air PERUMDAM yang{' '}
              <span className="bg-gradient-to-r from-primary to-sky-500 bg-clip-text text-transparent">
                cepat &amp; akuntabel.
              </span>
            </h1>
            <p className="max-w-xl text-balance text-base text-muted-foreground md:text-lg">
              SIAGA TIARA mengelola aduan pelanggan dari WhatsApp dan web dalam satu sistem.
              Dengan SLA otomatis, dokumentasi foto, dan insight executive berbasis Tiara AI.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-11">
                <Link href="/login">
                  Masuk Dashboard <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-11">
                <Link href="/verify/CONTOH-XXXXXX">Verifikasi Dokumen</Link>
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 text-xs text-muted-foreground">
              <span>12 Cabang Lombok Tengah</span>
              <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
              <span>SLA 2 / 4 / 8 / 24 jam</span>
              <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
              <span>RBAC + Audit log</span>
            </div>
          </div>

          {/* Visual mock */}
          <div className="relative">
            <div className="absolute -left-6 top-12 hidden h-40 w-40 rounded-full bg-primary/20 blur-3xl md:block" />
            <div className="absolute -right-10 bottom-6 hidden h-40 w-40 rounded-full bg-amber-300/30 blur-3xl md:block" />
            <div className="siaga-card-elevated relative overflow-hidden p-6">
              <div className="flex items-center justify-between">
                <p className="stat-label">Ringkasan Hari Ini</p>
                <span className="siaga-pill">Bulan Berjalan</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <MiniStat label="Aduan masuk" value="42" tone="info" />
                <MiniStat label="Aktif" value="9" tone="warn" />
                <MiniStat label="Selesai" value="33" tone="success" />
              </div>
              <div className="mt-5 rounded-lg border bg-muted/40 p-3">
                <p className="text-xs font-medium">Cabang Perlu Perhatian</p>
                <ul className="mt-2 space-y-1.5 text-xs">
                  <li className="flex justify-between"><span>Cabang Praya</span><span className="text-amber-600">Skor 18</span></li>
                  <li className="flex justify-between"><span>Cabang Pujut</span><span className="text-amber-600">Skor 14</span></li>
                  <li className="flex justify-between"><span>Cabang Janapria</span><span className="text-amber-600">Skor 11</span></li>
                </ul>
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-lg border bg-card p-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <div className="text-xs">
                  <p className="font-medium">Tiara AI</p>
                  <p className="text-muted-foreground">Cabang dengan tren tinggi minggu ini: Praya, Pujut. Disarankan audit jaringan distribusi.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container grid gap-4 pb-16 md:grid-cols-3">
        <Feature icon={<MessageCircle className="h-4 w-4" />} title="Multichannel" body="Aduan dari WhatsApp pelanggan, web admin, dan petugas lapangan dalam satu antrian." />
        <Feature icon={<Activity className="h-4 w-4" />} title="SLA otomatis" body="Hitung due date berdasarkan prioritas: Darurat 2j, Tinggi 4j, Sedang 8j, Rendah 24j." />
        <Feature icon={<ImageIcon className="h-4 w-4" />} title="Dokumentasi" body="Foto sebelum, proses, dan selesai tersimpan ke Google Drive. Foto Selesai single-active." />
        <Feature icon={<FileSearch2 className="h-4 w-4" />} title="Audit lengkap" body="Setiap perubahan status terekam dengan aktor, waktu, dan catatan." />
        <Feature icon={<Sparkles className="h-4 w-4" />} title="Tiara AI" body="Conversational insight untuk direksi—cabang perlu perhatian, tren, efektivitas SLA." />
        <Feature icon={<ShieldCheck className="h-4 w-4" />} title="Aman" body="RBAC, rate-limit webhook, signature verify, password bcrypt, secrets di server." />
      </section>

      <footer className="border-t py-6">
        <div className="container flex flex-col items-center justify-between gap-2 text-xs text-muted-foreground md:flex-row">
          <p>© {new Date().getFullYear()} PERUMDAM Tirta Ardhia Rinjani · Kabupaten Lombok Tengah</p>
          <p>Dibuat oleh Tim IT Sekretariat Perusahaan</p>
        </div>
      </footer>
    </main>
  );
}

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="siaga-card p-5 transition-shadow hover:shadow-card">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span>
        <p className="font-semibold">{title}</p>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone: 'info' | 'warn' | 'success' }) {
  const cls =
    tone === 'warn' ? 'text-amber-600 bg-amber-50'
    : tone === 'success' ? 'text-emerald-600 bg-emerald-50'
    : 'text-sky-600 bg-sky-50';
  return (
    <div className={`rounded-lg p-3 ${cls}`}>
      <p className="text-[10px] uppercase tracking-wider">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
    </div>
  );
}
