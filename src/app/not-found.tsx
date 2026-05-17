import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="max-w-md rounded-xl border bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-siaga">SIAGA TIARA</p>
        <h1 className="mt-2 text-2xl font-semibold">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm text-muted-foreground">Periksa kembali tautan atau kembali ke beranda.</p>
        <Link href="/" className="mt-4 inline-block text-sm text-primary underline">Kembali ke beranda</Link>
      </div>
    </main>
  );
}
