import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { db } from '../lib/db';
async function main() {
  const { id } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const user = await db.user.findUnique({ where: { id }, select: { email: true } });
  if (!user?.email.startsWith('browser-') || !user.email.endsWith('@example.invalid'))
    throw Error('Not a browser test account');
  await db.user.delete({ where: { id } });
  console.log('Browser test account removed');
}
main().finally(() => db.$disconnect());
