import { D1Database, handleSyncGet, handleSyncPost } from './syncHandler';

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

interface WorkerEnv {
  DB?: D1Database;
  ASSETS: AssetsFetcher;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/sync') {
      if (request.method === 'GET') {
        return handleSyncGet(env.DB);
      }
      if (request.method === 'POST') {
        return handleSyncPost(env.DB, request);
      }
      return new Response('Method Not Allowed', { status: 405 });
    }

    return env.ASSETS.fetch(request);
  },
};
