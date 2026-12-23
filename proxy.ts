import { NextRequest, NextResponse } from 'next/server';
import { sameOriginMutation } from '@/lib/auth-policy';
export function proxy(req: NextRequest) {
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    !sameOriginMutation(
      req.headers.get('origin'),
      process.env.APP_URL ??
        req.nextUrl.protocol + '//' + (req.headers.get('host') ?? req.nextUrl.host),
      req.headers.get('sec-fetch-site'),
    )
  )
    return NextResponse.json({ error: 'Запит з іншого сайту відхилено.' }, { status: 403 });
  return NextResponse.next();
}
export const config = { matcher: '/api/:path*' };
