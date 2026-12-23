import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { saveTrainSchedule } from '@/lib/admin';
import { adminTrainSchema } from '@/lib/validation';
import { handleError, jsonError } from '@/lib/http';
export async function POST(req: NextRequest) {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    const input = adminTrainSchema.parse(await req.json());
    const result = await db.$transaction((tx) => saveTrainSchedule(tx, input), { timeout: 15000 });
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return handleError(error);
  }
}
