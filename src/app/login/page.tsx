'use client';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/brand/Logo';
import { Eye, EyeOff, MessageCircle, ShieldCheck, Activity } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

export default function LoginPage() {
  const router = useRouter();
  const sp = useSearchParams();
  const callbackUrl = sp.get('callbackUrl') ?? '/dashboard';
  const { toast } = useToast();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const r = await signIn('credentials', { username, password, redirect: false, callbackUrl });
    setLoading(false);
    if (r?.error) {
      toast({ variant: 'error', title: 'Gagal masuk', description: 'Username/password salah atau akun nonaktif.' });
      return;
    }
    router.replace(r?.url ?? callbackUrl);
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden lg:block">
        <div className="absolute inset-0 gradient-brand" />
        <div className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(255,255,255,.5) 0, transparent 35%), radial-gradient(circle at 80% 70%, rgba(255,255,255,.35) 0, transparent 35%)',
          }}
        />
        <div className="relative z-10 flex h-full flex-col justify-between p-10 text-white">
          <div className="flex items-center gap-2">
            <Logo variant="white" />
          </div>

          <div className="space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/80">
              PERUMDAM Tirta Ardhia Rinjani · Lombok Tengah
            </p>
            <h2 className="font-display text-balance text-4xl font-bold leading-[1.1] xl:text-5xl">
              Layanan aduan air bersih,
              <br /> cepat, transparan, dan terukur.
            </h2>
            <p className="max-w-md text-white/80">
              Kelola aduan pelanggan dari WhatsApp dan web dalam satu sistem terpusat.
              SLA otomatis, dokumentasi foto, hingga insight executive dengan Tiara AI.
            </p>

            <div className="grid max-w-md gap-3 pt-4">
              <Feature icon={<MessageCircle className="h-4 w-4" />} title="Multi channel" body="Aduan masuk dari WhatsApp, dashboard, dan menu admin." />
              <Feature icon={<Activity className="h-4 w-4" />} title="SLA real-time" body="Hitung otomatis berdasarkan prioritas: 2 / 4 / 8 / 24 jam." />
              <Feature icon={<ShieldCheck className="h-4 w-4" />} title="RBAC & Audit" body="Akses sesuai peran, riwayat perubahan tersimpan." />
            </div>
          </div>

          <p className="text-xs text-white/70">
            Dikelola oleh Tim IT Sekretariat Perusahaan.
          </p>
        </div>
      </section>

      {/* Form panel */}
      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Masuk Dashboard</p>
            <h1 className="font-display text-3xl font-bold tracking-tight">Selamat datang kembali</h1>
            <p className="text-sm text-muted-foreground">
              Login untuk Admin Pusat, Cabang, Petugas, dan Direksi. Pelanggan tetap dilayani via WhatsApp.
            </p>
          </div>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="u">Username</Label>
              <Input
                id="u"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="cth. superadmin"
                required
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="p">Password</Label>
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  {showPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {showPwd ? 'Sembunyikan' : 'Tampilkan'}
                </button>
              </div>
              <Input
                id="p"
                type={showPwd ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>

            <Button type="submit" disabled={loading} className="h-11 w-full text-sm font-semibold">
              {loading ? 'Memverifikasi…' : 'Masuk ke Dashboard'}
            </Button>
          </form>

          <p className="mt-6 rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
            Pelanggan tidak memerlukan login. Kirim pesan ke WhatsApp resmi PERUMDAM untuk membuat aduan, cek status, atau cek tagihan.
          </p>
        </div>
      </section>
    </main>
  );
}

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-white/10 p-3 ring-1 ring-white/20 backdrop-blur">
      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white/15">{icon}</span>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-white/80">{body}</p>
      </div>
    </div>
  );
}
