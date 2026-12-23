import 'dotenv/config';
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
const root = process.cwd(),
  data = path.join(root, 'data'),
  statusFile = path.join(data, 'timetable-sync-status.json'),
  lockFile = path.join(data, 'timetable-sync.lock'),
  candidate = path.join(data, 'official-candidate.json');
const INTERVAL = 6 * 3600000;
let stopped = false;
process.on('SIGINT', () => {
  stopped = true;
});
process.on('SIGTERM', () => {
  stopped = true;
});
async function readStatus() {
  try {
    return JSON.parse(await fs.readFile(statusFile, 'utf8'));
  } catch {
    return {};
  }
}
async function status(value: object) {
  const tmp = statusFile + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(value, null, 2));
  await fs.rename(tmp, statusFile);
}
function command(binary: string, args: string[], timeout: number) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn(binary, args, {
      cwd: root,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', (b) => {
      out = (out + b.toString()).slice(-100000);
    });
    child.stderr.on('data', () => {});
    const timer = setTimeout(() => {
      child.kill();
      reject(Error('Stage timeout'));
    }, timeout);
    child.on('error', () => {
      clearTimeout(timer);
      reject(Error('Stage unavailable'));
    });
    child.on('exit', (code) => {
      clearTimeout(timer);
      code === 0 ? resolve(out) : reject(Error('Stage rejected'));
    });
  });
}
async function lock() {
  try {
    const fd = await fs.open(lockFile, 'wx');
    await fd.writeFile(JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }));
    await fd.close();
    return true;
  } catch {
    try {
      const record = JSON.parse(await fs.readFile(lockFile, 'utf8'));
      let alive = true;
      try {
        process.kill(record.pid, 0);
      } catch {
        alive = false;
      }
      if (!alive) {
        await fs.unlink(lockFile);
        return lock();
      }
    } catch {}
    return false;
  }
}
async function cycle() {
  if (!(await lock())) {
    console.log('Timetable synchronization already active');
    return;
  }
  const previous = await readStatus(),
    startedAt = new Date().toISOString();
  try {
    await status({
      ...previous,
      state: 'running',
      stage: 'fetch',
      startedAt,
      nextRunAt: null,
      error: undefined,
    });
    await command(
      'python',
      ['-u', '-X', 'utf8', 'scripts/sync-official.py', '--output', candidate],
      12 * 60000,
    );
    await status({
      ...previous,
      state: 'running',
      stage: 'validate-and-import',
      startedAt,
      nextRunAt: null,
      error: undefined,
    });
    const output = await command(
      process.execPath,
      ['node_modules/tsx/dist/cli.mjs', 'scripts/import-official.ts', '--input', candidate],
      4 * 60000,
    );
    const result = JSON.parse(output.trim().split(/\r?\n/).at(-1)!);
    const parsed = JSON.parse(await fs.readFile(candidate, 'utf8'));
    const archiveDir = path.join(data, 'timetable-snapshots');
    await fs.mkdir(archiveDir, { recursive: true });
    await fs.writeFile(
      path.join(archiveDir, parsed.checkedAt.replace(/[:.]/g, '-') + '.json'),
      JSON.stringify(parsed),
    );
    const temporary = path.join(data, 'official-timetable.json.tmp');
    await fs.writeFile(temporary, JSON.stringify(parsed, null, 2));
    await fs.rename(temporary, path.join(data, 'official-timetable.json'));
    let noticesRefreshed = false;
    try {
      await command('python', ['-X', 'utf8', 'scripts/sync-notices.py'], 5 * 60000);
      await command(
        process.execPath,
        ['node_modules/tsx/dist/cli.mjs', 'scripts/import-notices.ts'],
        2 * 60000,
      );
      noticesRefreshed = true;
    } catch {}
    const finishedAt = new Date().toISOString();
    await status({
      state: 'success',
      stage: 'complete',
      startedAt,
      finishedAt,
      lastSuccessAt: finishedAt,
      nextRunAt: new Date(Date.now() + INTERVAL).toISOString(),
      intervalHours: 6,
      result,
      noticesRefreshed,
    });
    console.log(JSON.stringify({ state: 'success', ...result, noticesRefreshed }));
  } catch {
    const failedAt = new Date().toISOString();
    await status({
      ...previous,
      state: 'error',
      stage: 'retained-previous',
      startedAt,
      failedAt,
      nextRunAt: new Date(Date.now() + 15 * 60000).toISOString(),
      intervalHours: 6,
      error: 'Не вдалося підтвердити повний офіційний знімок. Останні успішні розклади збережені.',
    });
    console.error('Timetable sync failed; prior schedules retained; retry in 15 minutes');
  } finally {
    await fs.unlink(lockFile).catch(() => {});
  }
}
async function main() {
  await fs.mkdir(data, { recursive: true });
  const once = process.argv.includes('--once');
  do {
    const s = await readStatus();
    const next = s.nextRunAt
      ? Date.parse(s.nextRunAt)
      : s.lastSuccessAt
        ? Date.parse(s.lastSuccessAt) + INTERVAL
        : 0;
    const due = once || s.state === 'running' || Date.now() >= next;
    if (due) await cycle();
    if (once || stopped) break;
    for (let i = 0; i < 60 && !stopped; i++) await new Promise((r) => setTimeout(r, 1000));
  } while (!stopped);
}
main().catch(() => {
  console.error('Timetable worker could not start');
  process.exitCode = 1;
});
