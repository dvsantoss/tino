import { createPrismaClient } from '@repo/database';

import { env } from '@shared/config/env.js';

export const prisma = createPrismaClient(env.DATABASE_URL);
