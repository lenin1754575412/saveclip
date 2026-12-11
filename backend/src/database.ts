import { PrismaClient } from '@prisma/client';

import { createPrismaPersistence } from './persistence.ts';

export const prisma = new PrismaClient();
export const persistence = createPrismaPersistence(prisma);
