import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient({ log: [] });
async function main() {
  try {
    await db.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(
        'CREATE INDEX IF NOT EXISTS "Train_number_idx" ON "Train"("number")',
      );
      await tx.$executeRawUnsafe('DROP INDEX IF EXISTS "Train_number_key"');
    });
    console.log('Train number index updated; existing rows preserved.');
  } catch (e: any) {
    console.error('Index update failed:', e.code ?? e.name);
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
main();
