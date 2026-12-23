import { NextResponse } from 'next/server';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { isAdmin } from '@/lib/auth';
import { jsonError, handleError } from '@/lib/http';
export const runtime = 'nodejs';
export async function GET() {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    let status;
    try {
      status = JSON.parse(
        await fs.readFile(path.join(process.cwd(), 'data/timetable-sync-status.json'), 'utf8'),
      );
    } catch {
      status = { state: 'not-started', intervalHours: 6 };
    }
    return NextResponse.json(status, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return handleError(e);
  }
}
export async function POST() {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    const child = spawn(
      process.execPath,
      [
        path.join(process.cwd(), 'node_modules/tsx/dist/cli.mjs'),
        path.join(process.cwd(), 'scripts/sync-timetables.ts'),
        '--once',
      ],
      { cwd: process.cwd(), detached: true, windowsHide: true, stdio: 'ignore' },
    );
    await new Promise<void>((resolve, reject) => {
      child.once('spawn', () => resolve());
      child.once('error', reject);
    });
    child.unref();
    return NextResponse.json(
      {
        ok: true,
        message: 'Перевірку запущено. Попередні розклади доступні до успішного завершення.',
      },
      { status: 202 },
    );
  } catch (e) {
    return handleError(e);
  }
}
