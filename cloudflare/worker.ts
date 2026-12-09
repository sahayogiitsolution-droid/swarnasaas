import { D1Database, handleSyncGet, handleSyncPost } from './syncHandler';
import { AuthEnv, handleAuthRequest } from './authHandler';
import { handleInvoicePdfGet, handleInvoicePdfPost } from './invoicePdfHandler';

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

interface WorkerEnv extends AuthEnv {
  DB?: D1Database;
  ASSETS: AssetsFetcher;
}

const applySecurityHeaders = (response: Response, pathname: string): Response => {
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), payment=()');
  headers.set('X-Permitted-Cross-Domain-Policies', 'none');

  if (pathname.startsWith('/api/')) {
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    headers.set('Pragma', 'no-cache');
  } else {
    const contentType = headers.get('Content-Type') || '';
    if (contentType.includes('text/html') || pathname === '/' || !pathname.includes('.')) {
      headers.set(
        'Content-Security-Policy',
        [
          "default-src 'self'",
          "script-src 'self'",
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob: https://images.unsplash.com",
          "font-src 'self' data:",
          "connect-src 'self'",
          "worker-src 'self'",
          "manifest-src 'self'",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self' https://wa.me",
        ].join('; ')
      );
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    let response: Response;

    if (url.pathname === '/api/sync') {
      if (request.method === 'GET') {
        response = await handleSyncGet(env.DB, request);
      } else if (request.method === 'POST') {
        response = await handleSyncPost(env.DB, request);
      } else {
        response = new Response('Method Not Allowed', { status: 405 });
      }
      return applySecurityHeaders(response, url.pathname);
    }

    if (url.pathname === '/api/auth') {
      response = await handleAuthRequest(env, request);
      return applySecurityHeaders(response, url.pathname);
    }

    if (url.pathname === '/api/invoice-pdf') {
      if (request.method === 'GET') {
        response = await handleInvoicePdfGet(env.DB, request);
      } else if (request.method === 'POST') {
        response = await handleInvoicePdfPost(env.DB, request);
      } else {
        response = new Response('Method Not Allowed', { status: 405 });
      }
      return applySecurityHeaders(response, url.pathname);
    }

    const assetResponse = await env.ASSETS.fetch(request);
    return applySecurityHeaders(assetResponse, url.pathname);
  },
};
