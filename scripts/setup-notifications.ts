import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
async function main() {
  await db.$executeRawUnsafe(
    'ALTER TABLE "Favorite" ADD COLUMN IF NOT EXISTS "notificationsEnabled" BOOLEAN NOT NULL DEFAULT true',
  );
  await db.$executeRawUnsafe(
    `CREATE TABLE IF NOT EXISTS "UserNotification" ("id" TEXT PRIMARY KEY,"userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,"favoriteId" TEXT NOT NULL REFERENCES "Favorite"("id") ON DELETE CASCADE,"fingerprint" TEXT NOT NULL,"payload" JSONB NOT NULL,"readAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  );
  await db.$executeRawUnsafe(
    'CREATE UNIQUE INDEX IF NOT EXISTS "UserNotification_favoriteId_fingerprint_key" ON "UserNotification" ("favoriteId","fingerprint")',
  );
  await db.$executeRawUnsafe(
    'CREATE INDEX IF NOT EXISTS "UserNotification_userId_createdAt_idx" ON "UserNotification" ("userId","createdAt")',
  );
  console.log('Notifications storage ready');
}
main().finally(() => db.$disconnect());
