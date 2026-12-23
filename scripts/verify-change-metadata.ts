import 'dotenv/config';
import { getPublicChanges } from '../lib/public-changes';
import { db } from '../lib/db';
async function main() {
  const notices = await getPublicChanges();
  const missing = notices.filter((n) => !n.routeName);
  console.log(
    JSON.stringify({
      total: notices.length,
      missing: missing.map((n) => ({ title: n.title, trainId: n.trainId })),
    }),
  );
  if (missing.length) throw Error('Missing route metadata');
}
main().finally(() => db.$disconnect());
