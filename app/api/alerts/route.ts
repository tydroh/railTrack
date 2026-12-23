import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { jsonError, handleError } from '@/lib/http';
export async function GET() {
  try {
    const user = await getSession();
    if (!user) return jsonError('Увійдіть в акаунт.', 401);
    const [alerts, unreadCount] = await Promise.all([
      db.userNotification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      db.userNotification.count({ where: { userId: user.id, readAt: null } }),
    ]);
    return NextResponse.json({ alerts, unreadCount }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return handleError(e);
  }
}
export async function PATCH(req: NextRequest) {
  try {
    const user = await getSession();
    if (!user) return jsonError('Увійдіть в акаунт.', 401);
    const body = z
      .object({ id: z.string().optional(), all: z.boolean().optional() })
      .refine((b) => !!b.id || b.all === true)
      .parse(await req.json());
    await db.userNotification.updateMany({
      where: { userId: user.id, readAt: null, ...(body.all ? {} : { id: body.id }) },
      data: { readAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
