import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient({ log: [] });
async function main() {
  try {
    await db.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(
        'CREATE TABLE IF NOT EXISTS "DelaySnapshot" ("sourceUpdatedAt" TIMESTAMP(3) NOT NULL PRIMARY KEY,"firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"records" JSONB NOT NULL)',
      );
      await tx.$executeRawUnsafe(
        'CREATE TABLE IF NOT EXISTS "DelayPoll" ("collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP PRIMARY KEY,"sourceUpdatedAt" TIMESTAMP(3),"available" BOOLEAN NOT NULL,"fresh" BOOLEAN NOT NULL)',
      );
      await tx.$executeRawUnsafe(
        'CREATE INDEX IF NOT EXISTS "DelayPoll_collectedAt_idx" ON "DelayPoll"("collectedAt")',
      );
    });
    console.log('Delay history tables ready; existing data preserved.');
  } catch (e: any) {
    console.error('History setup failed:', e.code ?? e.name);
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
main();
