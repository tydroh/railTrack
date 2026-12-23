import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient({ log: [] });
async function main() {
  try {
    console.log(
      JSON.stringify({
        connected: true,
        stations: await db.station.count(),
        trains: await db.train.count(),
      }),
    );
  } catch (e: any) {
    console.log(
      JSON.stringify({
        connected: false,
        code: e.code ?? e.errorCode ?? 'connection_failed',
        kind: e.name,
      }),
    );
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
main();
