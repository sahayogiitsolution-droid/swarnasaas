import { handleInvoicePdfGet, handleInvoicePdfPost } from '../../cloudflare/invoicePdfHandler';
import { D1Database } from '../../cloudflare/syncHandler';

interface PagesEnv {
  DB?: D1Database;
}

interface PagesContext {
  request: Request;
  env: PagesEnv;
}

export const onRequestGet = (context: PagesContext) => handleInvoicePdfGet(context.env.DB, context.request);
export const onRequestPost = (context: PagesContext) => handleInvoicePdfPost(context.env.DB, context.request);
