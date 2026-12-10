import { PASSWORD_SALT_ROUNDS } from '@repo/shared';
import { hash } from 'bcrypt';

import { createPrismaClient } from '../client.js';
import { readSeedUser } from './seed-user.js';
import { seed } from './seed.js';

// Entrada do `prisma db seed`; o .env é carregado pelo prisma.config.ts
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL não definida (veja packages/database/.env.example)');

// Valida o usuário antes de conectar: um .env errado não grava nada
const { password, ...user } = readSeedUser();
const passwordHash = await hash(password, PASSWORD_SALT_ROUNDS);

const prisma = createPrismaClient(url);
try {
  const { transactions } = await seed(prisma, { user: { ...user, passwordHash } });
  console.log(`Seed concluído: ${user.email} recriado com ${transactions} transações.`);
} finally {
  await prisma.$disconnect();
}
