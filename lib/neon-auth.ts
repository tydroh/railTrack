import { createNeonAuth } from '@neondatabase/auth/next/server';
import { createAuthServer, extractNeonAuthCookies } from '@neondatabase/auth/server';
import { headers } from 'next/headers';

function authConfig() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret) throw new Error('Neon Auth configuration is incomplete');
  return { baseUrl, secret };
}

export function neonAuth() {
  const { baseUrl, secret } = authConfig();
  return createNeonAuth({ baseUrl, cookies: { secret } });
}

export function readNeonSession() {
  const { baseUrl, secret } = authConfig();
  return createAuthServer({
    baseUrl,
    cookieSecret: secret,
    context: async () => {
      const requestHeaders = await headers();
      return {
        getCookies: () => extractNeonAuthCookies(requestHeaders),
        getHeader: (name) => requestHeaders.get(name),
        getOrigin: () => requestHeaders.get('origin') ?? '',
        getFramework: () => 'nextjs',
        // Server Components can read the session. The auth route owns cookie writes.
        setCookie() {},
      };
    },
  }).getSession();
}
