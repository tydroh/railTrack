import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { isAdmin } from '@/lib/auth';
import { handleError, jsonError } from '@/lib/http';
export async function POST(req: NextRequest) {
  try {
    if (!(await isAdmin())) return jsonError('Доступ лише для адміністратора.', 403);
    const input = z
      .object({ sourceId: z.string().min(1), verified: z.boolean() })
      .parse(await req.json());
    const source = await db.dataSource.findUnique({ where: { id: input.sourceId } });
    if (!source) return jsonError('Джерело не знайдено.', 404);
    if (source.kind === 'DEMO' && input.verified)
      return jsonError('Демонстраційні дані не можна позначити як перевірені реальні розклади.');
    if (input.verified && !source.url)
      return jsonError('Спочатку додайте посилання на першоджерело.');
    const updated = await db.dataSource.update({
      where: { id: input.sourceId },
      data: { verified: input.verified, checkedAt: new Date() },
    });
    return NextResponse.json({ source: updated });
  } catch (error) {
    return handleError(error);
  }
}
