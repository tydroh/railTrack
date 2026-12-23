import { NextResponse } from 'next/server';
import { getDelays } from '@/lib/delays';
export const dynamic = 'force-dynamic';
export async function GET() {
  return NextResponse.json(await getDelays(), { headers: { 'Cache-Control': 'no-store' } });
}
