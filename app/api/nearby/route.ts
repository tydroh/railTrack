import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleError, jsonError } from '@/lib/http';
function haversine(a: number, b: number, c: number, d: number) {
  const rad = Math.PI / 180,
    R = 6371;
  const dLat = (c - a) * rad,
    dLon = (d - b) * rad;
  const x =
    Math.sin(dLat / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return jsonError('Не вказана станція');
    const station = await db.station.findUnique({ where: { id } });
    if (!station || station.latitude == null || station.longitude == null)
      return NextResponse.json({ stations: [] });
    const all = await db.station.findMany({
      where: { id: { not: id }, latitude: { not: null }, longitude: { not: null } },
    });
    const items = all
      .map((item) => ({
        id: item.id,
        name: item.name,
        slug: item.slug,
        distanceKm:
          Math.round(
            haversine(station.latitude!, station.longitude!, item.latitude!, item.longitude!) * 10,
          ) / 10,
      }))
      .filter((item) => item.distanceKm <= 25)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 8);
    return NextResponse.json({ stations: items });
  } catch (error) {
    return handleError(error);
  }
}
