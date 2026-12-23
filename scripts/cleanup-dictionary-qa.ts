import 'dotenv/config';
import { db } from '../lib/db';
async function main() {
  console.log({
    removed: (
      await db.station.deleteMany({
        where: { code: 'TEST-DICT-QA', slug: 'test-dict-qa', name: 'Тест довідника' },
      })
    ).count,
  });
}
main().finally(() => db.$disconnect());
