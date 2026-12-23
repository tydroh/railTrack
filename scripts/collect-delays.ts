import 'dotenv/config';
import { getDelays } from '../lib/delays';
import { db } from '../lib/db';
const once = process.argv.includes('--once');
let stopping = false;
process.on('SIGINT', () => {
  stopping = true;
});
process.on('SIGTERM', () => {
  stopping = true;
});
async function main() {
  do {
    try {
      const feed = await getDelays({ persist: true });
      console.log(
        JSON.stringify({
          checkedAt: feed.checkedAt,
          publishedAt: feed.updatedAt,
          sourceAvailable: feed.available,
          records: feed.records.length,
          historyStored: feed.history?.available,
          observedDays: feed.history?.observedDays,
        }),
      );
    } catch {
      console.error('Delay collection failed; retrying next cycle');
    }
    if (once || stopping) break;
    for (let i = 0; i < 30 && !stopping; i++) await new Promise((r) => setTimeout(r, 1000));
  } while (!stopping);
  await db.$disconnect();
}
main().catch(() => {
  console.error('Collector stopped unexpectedly');
  process.exitCode = 1;
});
