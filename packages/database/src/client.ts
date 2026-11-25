import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from './generated/prisma/client.js';
import { assertIntegerMoney } from './money-guard.js';

const WRITE_OPERATIONS = new Set([
  'create',
  'createMany',
  'createManyAndReturn',
  'update',
  'updateMany',
  'updateManyAndReturn',
  'upsert',
]);

// Quem usa o pacote decide de onde vem a URL (o pacote não lê env em runtime)
export function createPrismaClient(connectionString: string) {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) }).$extends({
    query: {
      $allModels: {
        $allOperations({ operation, args, query }) {
          if (WRITE_OPERATIONS.has(operation)) assertIntegerMoney(args);
          return query(args);
        },
      },
    },
  });
}

export type DatabaseClient = ReturnType<typeof createPrismaClient>;
