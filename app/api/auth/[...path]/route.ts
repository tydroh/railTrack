import { neonAuth } from '@/lib/neon-auth';

type Context = { params: Promise<{ path: string[] }> };

export function GET(request: Request, context: Context) {
  return neonAuth().handler().GET(request, context);
}

export function POST(request: Request, context: Context) {
  return neonAuth().handler().POST(request, context);
}
