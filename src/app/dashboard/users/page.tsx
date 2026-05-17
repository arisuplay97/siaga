import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { UsersClient } from './UsersClient';

export const dynamic = 'force-dynamic';

export default async function UsersPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;
  if (!['SUPER_ADMIN', 'ADMIN_PUSAT'].includes(role)) redirect('/dashboard');
  const [users, branches] = await Promise.all([
    prisma.user.findMany({ include: { branch: true }, orderBy: [{ isActive: 'desc' }, { name: 'asc' }] }),
    prisma.branch.findMany({ where: { isActive: true }, orderBy: { code: 'asc' } }),
  ]);
  return (
    <UsersClient
      currentUserId={(session!.user as any).id}
      currentRole={role}
      branches={branches.map((b) => ({ code: b.code, name: b.name }))}
      users={users.map((u) => ({
        id: u.id,
        name: u.name,
        username: u.username,
        phone: u.phone,
        role: u.role,
        branchCode: u.branch?.code ?? null,
        branchName: u.branch?.name ?? null,
        isActive: u.isActive,
        createdAt: u.createdAt.toISOString(),
      }))}
    />
  );
}
