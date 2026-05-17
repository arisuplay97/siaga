/**
 * SIAGA TIARA - Database Seed
 * Membuat data master cabang & bootstrap super admin.
 */
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const BRANCHES: { name: string; code: string }[] = [
  { name: 'Cabang Praya', code: 'PRY' },
  { name: 'Cabang Praya Tengah', code: 'PTE' },
  { name: 'Cabang Praya Barat', code: 'PRB' },
  { name: 'Cabang Praya Barat Daya', code: 'PRBD' },
  { name: 'Cabang Praya Timur', code: 'PRT' },
  { name: 'Cabang Pujut', code: 'PJT' },
  { name: 'Cabang Jonggat', code: 'JGT' },
  { name: 'Cabang Batukliang', code: 'BTK' },
  { name: 'Cabang Batukliang Utara', code: 'BTU' },
  { name: 'Cabang Kopang', code: 'KPG' },
  { name: 'Cabang Janapria', code: 'JNP' },
  { name: 'Cabang Pringgarata', code: 'PGR' },
];

async function main() {
  console.log('Seeding cabang...');
  for (const b of BRANCHES) {
    await prisma.branch.upsert({
      where: { code: b.code },
      update: { name: b.name, isActive: true },
      create: { name: b.name, code: b.code, isActive: true },
    });
  }

  const adminUsername = process.env.BOOTSTRAP_ADMIN_USERNAME ?? 'superadmin';
  const adminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD ?? 'ChangeMe123!';
  const adminName = process.env.BOOTSTRAP_ADMIN_NAME ?? 'Super Admin SIAGA';
  const adminPhone = process.env.BOOTSTRAP_ADMIN_PHONE ?? '6281234567890';

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  console.log(`Bootstrap super admin: ${adminUsername}`);
  await prisma.user.upsert({
    where: { username: adminUsername },
    update: {
      name: adminName,
      role: Role.SUPER_ADMIN,
      isActive: true,
    },
    create: {
      username: adminUsername,
      name: adminName,
      phone: adminPhone,
      role: Role.SUPER_ADMIN,
      passwordHash,
      isActive: true,
    },
  });

  console.log('Seed selesai.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
