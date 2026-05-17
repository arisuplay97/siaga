import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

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
      <div>
        <h1 className="text-2xl font-semibold">Dokumentasi Foto</h1>
        <p className="text-sm text-muted-foreground">
          Foto disimpan ke Google Drive. Foto Selesai hanya satu yang aktif per aduan; jika diunggah ulang, foto lama dinonaktifkan tapi tidak dihapus permanen.
        </p>
      </div>

      {photos.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Belum ada foto yang diunggah. Upload foto melalui menu Aduan → tombol Foto.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-4">
          {photos.map((p) => (
            <Card key={p.id}>
              <CardHeader>
                <CardTitle className="font-mono text-sm">{p.complaint.ticketId}</CardTitle>
                <CardDescription>{p.complaint.branch.code} · <Badge variant="muted">{p.photoType}</Badge></CardDescription>
              </CardHeader>
              <CardContent>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.mediaUrl ?? p.fileUrl} alt={p.photoType} className="h-40 w-full rounded border object-cover" />
                {p.caption ? <p className="mt-2 text-xs text-muted-foreground">{p.caption}</p> : null}
                <Link href={p.fileUrl} target="_blank" className="mt-2 block text-xs text-primary underline-offset-2 hover:underline">
                  Buka di Drive
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
