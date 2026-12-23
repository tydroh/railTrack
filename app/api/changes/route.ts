import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleError } from '@/lib/http';
export async function GET() {
  try {
    const changes = await db.changeNotice.findMany({
      where: { active: true },
      orderBy: { publishedAt: 'desc' },
      take: 60,
      include: { train: { select: { number: true } }, station: { select: { name: true } } },
    });
    return NextResponse.json({ changes });
  } catch (error) {
    return handleError(error);
  }
}
