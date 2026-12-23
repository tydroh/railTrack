import 'dotenv/config';
import { db } from '../lib/db';
async function main() {
  console.log(
    JSON.stringify(
      await db.changeNotice.findMany({
        where: { title: { contains: '6013' } },
        select: {
          id: true,
          title: true,
          active: true,
          verified: true,
          sourceUrl: true,
          startsOn: true,
          endsOn: true,
          trainId: true,
          kind: true,
        },
      }),
    ),
  );
}
main().finally(() => db.$disconnect());
