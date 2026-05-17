import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="siaga-card-elevated max-w-md p-8 text-center">
        <div className="mx-auto mb-4 inline-flex"><Logo /></div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">404</p>
        <h1 className="mt-1 font-display text-2xl font-bold">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Periksa kembali tautan atau kembali ke beranda untuk melanjutkan.
        </p>
        <Button asChild className="mt-5">
          <Link href="/">Kembali ke beranda</Link>
        </Button>
      </div>
    </main>
  );
}
