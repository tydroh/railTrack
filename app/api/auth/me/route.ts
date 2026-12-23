import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { handleError } from '@/lib/http';
export async function GET() {
  try {
    const user = await getSession();
    return NextResponse.json(
      { user },
      { status: user ? 200 : 401, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return handleError(error);
  }
}
