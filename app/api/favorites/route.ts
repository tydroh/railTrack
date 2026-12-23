import { z } from 'zod';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { favoriteSchema } from '@/lib/validation';
import { handleError, jsonError } from '@/lib/http';
export async function GET() {
  try {
    const user = await getSession();
    if (!user) return jsonError('Увійдіть в акаунт.', 401);
    const favorites = await db.favorite.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      include: { origin: true, destination: true },
    });
    return NextResponse.json({ favorites });
  } catch (error) {
    return handleError(error);
  }
}
export async function POST(req: NextRequest) {
  try {
    const user = await getSession();
    if (!user) return jsonError('Увійдіть в акаунт.', 401);
    const body = favoriteSchema.extend({ notificationsEnabled: z.boolean().optional() }).parse(await req.json());
    if (body.from === body.to) return jsonError('Оберіть різні станції');
    const stationCount = await db.station.count({ where: { id: { in: [body.from, body.to] } } });
    if (stationCount !== 2) return jsonError('Станцію не знайдено', 404);
    const favorite = await db.favorite.upsert({
      where: {
        userId_originId_destinationId: {
          userId: user.id,
          originId: body.from,
          destinationId: body.to,
        },
      },
      update: { label: body.label, ...(body.notificationsEnabled !== undefined ? { notificationsEnabled: body.notificationsEnabled } : {}) },
      create: { userId: user.id, originId: body.from, destinationId: body.to, label: body.label },
    });
    return NextResponse.json({ favorite });
  } catch (error) {
    return handleError(error);
  }
}
export async function DELETE(req: NextRequest) {
  try {
    const user = await getSession();
    if (!user) return jsonError('Увійдіть в акаунт.', 401);
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return jsonError('Не вказано ID');
    await db.favorite.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getSession();
    if (!user) return jsonError('Увійдіть в акаунт.', 401);
    const body = z
      .object({ id: z.string().min(1), notificationsEnabled: z.boolean() })
      .parse(await req.json());
    const result = await db.favorite.updateMany({
      where: { id: body.id, userId: user.id },
      data: { notificationsEnabled: body.notificationsEnabled },
    });
    if (!result.count) return jsonError('Маршрут не знайдено.', 404);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
