import { AuthEnv, handleAuthRequest } from '../../cloudflare/authHandler';

interface PagesContext {
  request: Request;
  env: AuthEnv;
}

export const onRequest = (context: PagesContext) => handleAuthRequest(context.env, context.request);
