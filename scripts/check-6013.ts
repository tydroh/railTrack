import 'dotenv/config';
import { db } from '../lib/db';
async function main() {
  console.log(
    JSON.stringify(
      await db.schedule.findMany({
        where: { train: { number: '6013' } },
        orderBy: { version: 'desc' },
        select: {
          version: true,
          status: true,
          startsOn: true,
          endsOn: true,
          train: { select: { title: true } },
          source: { select: { kind: true, verified: true, url: true } },
          calendar: { select: { weekdays: true } },
        },
      }),
    ),
  );
}
main().finally(() => db.$disconnect());
