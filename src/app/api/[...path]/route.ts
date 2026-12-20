import type { NextRequest } from 'next/server';

/**
 * Forwards every /api/* request to the Express API.
 *
 * The API address (API_URL) is read when each request arrives, not when the site is built. That way a change of the
 * API_URL secret takes effect after a simple restart, and the site works on hosts that only provide secrets at runtime.
 * The browser only ever talks to the website's own origin, so the login cookies stay first-party.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SKIP = new Set(['connection', 'keep-alive', 'transfer-encoding', 'te', 'trailer', 'upgrade', 'proxy-authorization', 'proxy-authenticate', 'host', 'content-length']);

async function forward(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const base = (process.env.API_URL || 'http://localhost:4000').trim().replace(/\/+$/, '');
  const { path } = await ctx.params;
  const target = `${base}/api/${path.map(encodeURIComponent).join('/')}${req.nextUrl.search}`;

  const headers = new Headers();
  req.headers.forEach((value, key) => { if (!SKIP.has(key)) headers.set(key, value); });
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (host) headers.set('x-forwarded-host', host);
  headers.set('x-forwarded-proto', req.headers.get('x-forwarded-proto') ?? req.nextUrl.protocol.replace(':', ''));

  const init: RequestInit = { method: req.method, headers, redirect: 'manual', cache: 'no-store' };
  if (req.method !== 'GET' && req.method !== 'HEAD') init.body = await req.arrayBuffer();

  let res: Response;
  try {
    res = await fetch(target, init);
  } catch {
    return Response.json({ error: 'The server is not reachable right now. Please wait a minute and try again.' }, { status: 502 });
  }

  const out = new Headers();
  res.headers.forEach((value, key) => { if (!SKIP.has(key) && key !== 'content-encoding' && key !== 'set-cookie') out.set(key, value); });
  for (const cookie of res.headers.getSetCookie()) out.append('set-cookie', cookie);
  return new Response(res.body, { status: res.status, headers: out });
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE, forward as OPTIONS, forward as HEAD };
