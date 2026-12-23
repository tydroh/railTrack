import 'dotenv/config';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { db } from '../lib/db';
import { syncNotifications } from '../lib/notifications';
const exec = promisify(execFile);
let stop = false,
  lastImport = 0;
process.on('SIGINT', () => {
  stop = true;
});
process.on('SIGTERM', () => {
  stop = true;
});
async function main() {
  do {
    if (Date.now() - lastImport >= 15 * 60000) {
      try {
        await exec('python', ['-X', 'utf8', 'scripts/sync-notices.py'], {
          timeout: 240000,
          maxBuffer: 1024 * 1024,
          windowsHide: true,
        });
        await exec(
          process.execPath,
          ['node_modules/tsx/dist/cli.mjs', 'scripts/import-notices.ts'],
          { timeout: 120000, maxBuffer: 1024 * 1024, windowsHide: true },
        );
        lastImport = Date.now();
        console.log('Official movement notices refreshed');
      } catch {
        console.error('Official notices refresh failed; retained previous verified records');
        lastImport = Date.now() - 14 * 60000;
      }
    }
    try {
      const users = await db.user.findMany({
        where: { favorites: { some: { notificationsEnabled: true } } },
        select: { id: true },
      });
      for (const user of users) {
        if (stop) break;
        await syncNotifications(user.id);
      }
      console.log(
        JSON.stringify({ checkedAt: new Date().toISOString(), subscriptionsChecked: users.length }),
      );
    } catch {
      console.error('Notification delivery failed; retrying next cycle');
    }
    for (let i = 0; i < 60 && !stop; i++) await new Promise((r) => setTimeout(r, 1000));
  } while (!stop);
  await db.$disconnect();
}
main();
