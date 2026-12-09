import { D1Database, handleSyncGet, handleSyncPost } from '../../cloudflare/syncHandler';

interface PagesEnv {
  DB?: D1Database;
}

interface PagesContext {
  request: Request;
  env: PagesEnv;
}

export const onRequestGet = (context: PagesContext) => handleSyncGet(context.env.DB, context.request);
export const onRequestPost = (context: PagesContext) => handleSyncPost(context.env.DB, context.request);
