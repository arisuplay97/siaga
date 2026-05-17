import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { PageHeader } from '@/components/brand/PageHeader';
import { ImageIcon, ExternalLink } from 'lucide-react';
import { EmptyState } from '@/components/brand/EmptyState';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { formatDateID } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const TYPE_BADGE: Record<string, string> = {
  FOTO_PROSES:        'bg-amber-50 text-amber-700 ring-amber-200',
  FOTO_SELESAI:       'bg-emerald-50 text-emerald-700 ring-emerald-200',
  FOTO_SEBELUM:       'bg-slate-50 text-slate-700 ring-slate-200',
  FOTO_METER_LOKASI:  'bg-sky-50 text-sky-700 ring-sky-200',
  FOTO_LAINNYA:       'bg-muted text-muted-foreground ring-border',
};

export default async function DokumentasiPage({ searchParams }: { searchParams: { ticket?: string } }) {
  const session = await getServerSession(authOptions);
  const role = (session!.user as any).role as string;
  const branchId = (session!.user as any).branchId as string | null;

  const where: any = { isActive: true };
  if (role === 'CABANG' || role === 'PETUGAS') {
    where.complaint = { branchId };
  }
  if (searchParams.ticket) {
    where.complaint = { ...(where.complaint ?? {}), ticketId: searchParams.ticket.toUpperCase() };
  }

  const photos = await prisma.complaintPhoto.findMany({
    where,
    include: { complaint: { include: { branch: true } } },
    orderBy: { createdAt: 'desc' },
    take: 60,
  });

  return (
    <>
      <PageHeader
        icon={<ImageIcon className="h-5 w-5" />}
        title="Dokumentasi Foto"
        description="Foto disimpan ke Google Drive. Foto Selesai bersifat single-active per aduan; jika diunggah ulang, foto lama dinonaktifkan tapi tidak dihapus permanen."
        actions={
          <form className="flex items-center gap-2">
            <Input
              name="ticket"
              defaultValue={searchParams.ticket ?? ''}
              placeholder="Cari berdasarkan tiket..."
              className="h-9 w-64"
            />
            <Button size="sm" type="submit">Filter</Button>
          </form>
        }
      />

      {photos.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={<ImageIcon className="h-5 w-5" />}
              title="Belum ada foto yang diunggah"
              description="Upload foto via menu Aduan → tombol Foto, atau upload dari ringkasan aduan masing-masing."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {photos.map((p) => (
            <div key={p.id} className="group siaga-card overflow-hidden transition-shadow hover:shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <a href={p.fileUrl} target="_blank" rel="noreferrer" className="block aspect-[4/3] overflow-hidden bg-muted">
                <img
                  src={p.mediaUrl ?? p.fileUrl}
                  alt={p.photoType}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  loading="lazy"
                />
              </a>
              <div className="space-y-2 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Link href={`/dashboard/aduan?q=${p.complaint.ticketId}`} className="font-mono text-xs font-medium hover:text-primary">
                    {p.complaint.ticketId}
                  </Link>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${TYPE_BADGE[p.photoType] ?? TYPE_BADGE.FOTO_LAINNYA}`}>
                    {p.photoType.replace('FOTO_', '')}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {p.complaint.branch.name} · {formatDateID(p.createdAt)}
                </p>
                {p.caption ? <p className="line-clamp-2 text-xs">{p.caption}</p> : null}
                <a
                  href={p.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  <ExternalLink className="h-3 w-3" /> Buka di Drive
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
