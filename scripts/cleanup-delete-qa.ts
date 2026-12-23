import 'dotenv/config';
import { db } from '../lib/db';
async function main() {
  await db.$transaction(async (tx) => {
    const trains = await tx.train.findMany({
      where: { number: 'QA-DELETE-TEST', title: 'Тест видалення версії' },
      select: { id: true },
    });
    const ids = trains.map((t) => t.id);
    const routes = await tx.trainRoute.findMany({
      where: { trainId: { in: ids } },
      select: { id: true },
    });
    await tx.routeStop.deleteMany({ where: { routeId: { in: routes.map((r) => r.id) } } });
    await tx.trainRoute.deleteMany({ where: { trainId: { in: ids } } });
    await tx.train.deleteMany({ where: { id: { in: ids } } });
    await tx.serviceCalendar.deleteMany({
      where: { name: { startsWith: 'QA-DELETE-TEST • версія ' }, schedules: { none: {} } },
    });
    await tx.dataSource.deleteMany({
      where: { name: 'QA deletion test', schedules: { none: {} }, events: { none: {} } },
    });
  });
  console.log('QA cleanup complete');
}
main().finally(() => db.$disconnect());
