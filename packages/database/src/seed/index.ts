import { createPrismaClient } from '../client.js';
import { seed } from './seed.js';

// Entrada do `prisma db seed`; o DATABASE_URL vem do .env carregado pelo prisma.config.ts
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL não definida (veja packages/database/.env.example)');

const prisma = createPrismaClient(url);
try {
  const { transactions } = await seed(prisma);
  console.log(`Seed concluído: usuário de exemplo recriado com ${transactions} transações.`);
} finally {
  await prisma.$disconnect();
}
