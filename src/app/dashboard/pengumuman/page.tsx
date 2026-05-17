import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { PengumumanClient } from './PengumumanClient';

export const dynamic = 'force-dynamic';

export default async function PengumumanPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;
  if (!['SUPER_ADMIN', 'ADMIN_PUSAT'].includes(role)) redirect('/dashboard');
  const items = await prisma.announcement.findMany({ orderBy: { createdAt: 'desc' } });
  return (
    <PengumumanClient
      items={items.map((a) => ({
        id: a.id,
        title: a.title,
        content: a.content,
        status: a.status,
        startAt: a.startAt?.toISOString() ?? null,
        endAt: a.endAt?.toISOString() ?? null,
        repeatHours: a.repeatHours,
        createdAt: a.createdAt.toISOString(),
      }))}
    />
  );
}
