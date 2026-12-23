import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleError } from '@/lib/http';
export async function GET(req: NextRequest) {
  try {
    const q = (req.nextUrl.searchParams.get('q') ?? '').trim();
    const stations = await db.station.findMany({
      where: {
        AND: [
          {
            OR: [
              { code: { startsWith: 'UZ-' } },
              {
                routeStops: {
                  some: {
                    route: {
                      schedules: {
                        some: {
                          status: 'PUBLISHED',
                          train: { active: true },
                          source: { kind: { not: 'DEMO' } },
                        },
                      },
                    },
                  },
                },
              },
            ],
          },
          ...(q
            ? [
                {
                  OR: [
                    { name: { contains: q, mode: 'insensitive' as const } },
                    { aliases: { contains: q, mode: 'insensitive' as const } },
                    { code: { contains: q, mode: 'insensitive' as const } },
                  ],
                },
              ]
            : []),
        ],
      },
      orderBy: { name: 'asc' },
      ...(q ? { take: 100 } : {}),
      select: {
        id: true,
        name: true,
        slug: true,
        code: true,
        region: true,
        aliases: true,
        latitude: true,
        longitude: true,
      },
    });
    return NextResponse.json({ stations });
  } catch (error) {
    return handleError(error);
  }
}
