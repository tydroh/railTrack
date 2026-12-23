import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { isIsoDay, dayDate } from '@/lib/dates';
import { handleError, jsonError } from '@/lib/http';
export async function POST(req: NextRequest) {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    const data = z
      .object({
        calendarId: z.string(),
        date: z.string().refine(isIsoDay),
        operates: z.boolean(),
        note: z.string().max(200).default(''),
      })
      .parse(await req.json());
    const exception = await db.calendarException.upsert({
      where: { calendarId_day: { calendarId: data.calendarId, day: dayDate(data.date) } },
      update: { operates: data.operates, note: data.note },
      create: {
        calendarId: data.calendarId,
        day: dayDate(data.date),
        operates: data.operates,
        note: data.note,
      },
    });
    return NextResponse.json({ exception });
  } catch (error) {
    return handleError(error);
  }
}
