// Secure Invoice PDF Hosting & Token-Verified Download Handler for Cloudflare D1
// Allows authenticated ERP staff to host generated PDF invoices on D1 with 256-bit
// unguessable share tokens so customers receive a clickable PDF link directly on WhatsApp.

import { constantTimeEqual, generateRandomHex, resolveSessionFromRequest } from './authHandler';
import { D1Database, jsonResponse } from './syncHandler';

const MAX_PDF_BASE64_LEN = 700_000; // ~512 KB PDF safety cap

const ensureInvoicePdfTable = async (db: D1Database): Promise<void> => {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS invoice_pdfs (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        filename TEXT NOT NULL,
        share_token TEXT NOT NULL,
        pdf_base64 TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    )
    .run();
};

const sanitizePdfFilename = (raw: string): string => {
  const cleaned = (raw || 'invoice.pdf')
    .replace(/[^a-zA-Z0-9_.-]/g, '_')
    .replace(/\.+/g, '.');
  const withExt = cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
  return withExt.slice(0, 120);
};

const isValidPdfBase64 = (b64: string): boolean => {
  if (!b64 || b64.length > MAX_PDF_BASE64_LEN || !/^[A-Za-z0-9+/=]+$/.test(b64)) {
    return false;
  }
  try {
    const head = atob(b64.slice(0, 16));
    return head.startsWith('%PDF-');
  } catch {
    return false;
  }
};

export const handleInvoicePdfPost = async (
  db: D1Database | undefined,
  request: Request
): Promise<Response> => {
  if (!db) {
    return jsonResponse({ configured: false }, 200);
  }

  try {
    await ensureInvoicePdfTable(db);
    const session = await resolveSessionFromRequest(db, request);
    if (!session) {
      return jsonResponse({ configured: true, error: 'Authentication required.' }, 401);
    }

    let body: {
      invoiceId?: string;
      tenantId?: string;
      size?: string;
      filename?: string;
      pdfBase64?: string;
    };
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ configured: true, error: 'Invalid JSON body.' }, 400);
    }

    const invoiceId = String(body.invoiceId || '').trim().slice(0, 80);
    const tenantId = String(body.tenantId || '').trim().slice(0, 80);
    const sizeKey = body.size === 'thermal' ? 'thermal' : 'a4';
    const filename = sanitizePdfFilename(String(body.filename || 'invoice.pdf'));
    const pdfBase64 = String(body.pdfBase64 || '').trim();

    if (!invoiceId || !tenantId) {
      return jsonResponse({ configured: true, error: 'Missing invoiceId or tenantId.' }, 400);
    }

    if (session.shopId && tenantId !== session.shopId) {
      return jsonResponse({ configured: true, error: 'Forbidden: Cross-tenant PDF upload denied.' }, 403);
    }

    if (!isValidPdfBase64(pdfBase64)) {
      return jsonResponse({ configured: true, error: 'Invalid or oversized PDF payload.' }, 400);
    }

    const docId = `${invoiceId}:${sizeKey}`;
    const existing = await db
      .prepare('SELECT share_token, tenant_id FROM invoice_pdfs WHERE id = ?')
      .bind(docId)
      .all<{ share_token: string; tenant_id: string }>();

    if (existing.results.length > 0 && existing.results[0].tenant_id !== tenantId) {
      return jsonResponse({ configured: true, error: 'Forbidden invoice ownership mismatch.' }, 403);
    }

    const shareToken = existing.results[0]?.share_token || generateRandomHex(32);

    await db
      .prepare(
        `INSERT OR REPLACE INTO invoice_pdfs (id, tenant_id, filename, share_token, pdf_base64, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .bind(docId, tenantId, filename, shareToken, pdfBase64, new Date().toISOString())
      .run();

    return jsonResponse({
      configured: true,
      ok: true,
      id: docId,
      token: shareToken,
      filename,
    });
  } catch {
    return jsonResponse({ configured: true, error: 'Failed to store invoice PDF.' }, 500);
  }
};

export const handleInvoicePdfGet = async (
  db: D1Database | undefined,
  request: Request
): Promise<Response> => {
  if (!db) {
    return new Response('PDF service unavailable', { status: 404 });
  }

  try {
    await ensureInvoicePdfTable(db);
    const url = new URL(request.url);
    const docId = (url.searchParams.get('id') || '').trim();
    const token = (url.searchParams.get('token') || '').trim();

    if (!docId || !token || token.length < 32) {
      return new Response('Invoice PDF not found', { status: 404 });
    }

    const { results } = await db
      .prepare('SELECT filename, share_token, pdf_base64 FROM invoice_pdfs WHERE id = ?')
      .bind(docId)
      .all<{ filename: string; share_token: string; pdf_base64: string }>();

    if (results.length === 0) {
      return new Response('Invoice PDF not found', { status: 404 });
    }

    const row = results[0];
    if (!constantTimeEqual(token, row.share_token)) {
      return new Response('Invoice PDF not found', { status: 404 });
    }

    const binaryStr = atob(row.pdf_base64);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    const safeName = sanitizePdfFilename(row.filename);
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${safeName}"`,
        'Content-Security-Policy': 'sandbox',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Unable to load PDF', { status: 500 });
  }
};
