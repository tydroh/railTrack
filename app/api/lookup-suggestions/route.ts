import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { locationScore } from '@/lib/location-search';
export const dynamic = 'force-dynamic';
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 120),
    mode = req.nextUrl.searchParams.get('mode');
  if (q.length < 1) return NextResponse.json({ suggestions: [] });
  try {
    if (mode === 'train') {
      const trains = await db.train.findMany({
        where: { active: true, number: { contains: q, mode: 'insensitive' } },
        select: { id: true, number: true, title: true },
        orderBy: { number: 'asc' },
        take: 30,
      });
      return NextResponse.json({
        suggestions: trains
          .sort((a, b) => Number(b.number === q) - Number(a.number === q))
          .slice(0, 15)
          .map((t) => ({ id: t.id, value: t.number, label: `№ ${t.number}`, detail: t.title })),
      });
    }
    const stations = await db.station.findMany({
      where: { code: { startsWith: 'UZ-' } },
      select: { id: true, name: true, aliases: true, region: true },
    });
    return NextResponse.json({
      suggestions: stations
        .map((s) => ({ station: s, score: locationScore(s, q) }))
        .filter((x) => x.score < 99)
        .sort((a, b) => a.score - b.score || a.station.name.localeCompare(b.station.name, 'uk-UA'))
        .slice(0, 15)
        .map(({ station: s }) => ({
          id: s.id,
          value: s.name,
          label: s.name,
          detail: s.region.split(' » ').find((x) => x.includes('область')) ?? s.region,
        })),
    });
  } catch {
    return NextResponse.json({ suggestions: [] }, { status: 503 });
  }
}
