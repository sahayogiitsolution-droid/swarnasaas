import { D1Database, handleSyncGet, handleSyncPost } from '../../cloudflare/syncHandler';

interface Env {
  DB?: D1Database;
}

interface PagesContext {
  request: Request;
  env: Env;
}

export const onRequestGet = (context: PagesContext) => handleSyncGet(context.env.DB);

export const onRequestPost = (context: PagesContext) => handleSyncPost(context.env.DB, context.request);
