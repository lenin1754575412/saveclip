import { PrismaClient } from '@prisma/client';

import { hashPassword } from '../src/password.ts';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error('ADMIN_EMAIL debe ser un correo válido.');
}
if (!password || password.length < 10 || password.length > 256) {
  throw new Error('ADMIN_PASSWORD debe tener entre 10 y 256 caracteres.');
}

const prisma = new PrismaClient();

try {
  const admin = await prisma.user.upsert({
    where: { email },
    create: { email, passwordHash: hashPassword(password), role: 'ADMIN' },
    update: { passwordHash: hashPassword(password), role: 'ADMIN', status: 'ACTIVE' },
    select: { email: true },
  });
  console.log(`Administrador configurado: ${admin.email}`);
} finally {
  await prisma.$disconnect();
}
