import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient({ log: [] });
async function main() {
  try {
    console.log(
      JSON.stringify({
        stations: await db.station.count({ where: { code: { startsWith: 'UZ-' } } }),
        published: await db.schedule.count({
          where: { source: { kind: 'OFFICIAL' }, status: 'PUBLISHED' },
        }),
        conditionalDrafts: await db.schedule.count({
          where: { source: { kind: 'OFFICIAL' }, status: 'DRAFT' },
        }),
        officialTrains: await db.train.count({ where: { id: { startsWith: 'uz-train-' } } }),
        stops: await db.routeStop.count({ where: { routeId: { startsWith: 'uz-route-' } } }),
        activeDemo: await db.train.count({
          where: { number: { startsWith: 'DEMO-' }, active: true },
        }),
      }),
    );
  } catch (e: any) {
    console.error(e.code ?? e.name);
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
main();
