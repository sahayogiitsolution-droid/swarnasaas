// Server-Side Authentication Handler for Cloudflare Workers + D1
// Supports Super Admin (email + password) and Shop Admin/Staff passcode authentication
// using salted PBKDF2 / SHA-256 hashing via Web Crypto API and D1-backed Super Admin sessions.

import { D1Database, jsonResponse } from './syncHandler';

export interface AuthEnv {
  DB?: D1Database;
  SUPER_ADMIN_EMAIL?: string;
  SUPER_ADMIN_PASSWORD?: string;
}

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

const generateRandomHex = (byteLength = 16): string => {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
};

const hashPassword = async (password: string, salt: string): Promise<string> => {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return toHex(new Uint8Array(bits));
};

const constantTimeEqual = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
};

const ensureAuthTable = async (db: D1Database) => {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS auth_accounts (
        role_key TEXT PRIMARY KEY,
        email TEXT,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS auth_sessions (
        token TEXT PRIMARY KEY,
        role_key TEXT NOT NULL,
        expires_at TEXT NOT NULL
      )`
    )
    .run();
};

const createSuperAdminSession = async (db: D1Database): Promise<string> => {
  const token = generateRandomHex(32);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  await db
    .prepare('INSERT INTO auth_sessions (token, role_key, expires_at) VALUES (?, ?, ?)')
    .bind(token, 'super_admin', expiresAt)
    .run();
  return token;
};

const verifySuperAdminBearer = async (db: D1Database, request: Request): Promise<boolean> => {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  if (!token) return false;

  const { results } = await db
    .prepare('SELECT token, role_key, expires_at FROM auth_sessions WHERE token = ?')
    .bind(token)
    .all<{ token: string; role_key: string; expires_at: string }>();

  if (results.length === 0) return false;
  const session = results[0];
  if (session.role_key !== 'super_admin') return false;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    await db.prepare('DELETE FROM auth_sessions WHERE token = ?').bind(token).run();
    return false;
  }
  return true;
};

export const handleAuthRequest = async (
  env: AuthEnv,
  request: Request
): Promise<Response> => {
  const db = env.DB;
  if (!db) {
    return jsonResponse({ configured: false }, 200);
  }

  try {
    await ensureAuthTable(db);
    const url = new URL(request.url);

    if (request.method === 'GET') {
      if (url.searchParams.get('listShops') === 'true') {
        const authorized = await verifySuperAdminBearer(db, request);
        if (!authorized) {
          return jsonResponse({ configured: true, error: 'Super Admin authentication required.' }, 401);
        }

        const { results } = await db
          .prepare("SELECT role_key, email, updated_at FROM auth_accounts WHERE role_key LIKE 'shop:%'")
          .all<{ role_key: string; email: string | null; updated_at: string }>();

        return jsonResponse({
          configured: true,
          accounts: results.map((r) => ({
            roleKey: r.role_key,
            shopId: r.role_key.replace(/^shop:/, ''),
            email: r.email || undefined,
            updatedAt: r.updated_at,
            isSetup: true,
          })),
        });
      }

      const roleKey = url.searchParams.get('roleKey') || 'super_admin';
      if (roleKey === 'super_admin' && env.SUPER_ADMIN_EMAIL && env.SUPER_ADMIN_PASSWORD) {
        return jsonResponse({ configured: true, isSetup: true, viaEnv: true });
      }
      const { results } = await db
        .prepare('SELECT role_key, email FROM auth_accounts WHERE role_key = ?')
        .bind(roleKey)
        .all<{ role_key: string; email: string | null }>();
      return jsonResponse({
        configured: true,
        isSetup: results.length > 0,
        emailHint: results[0]?.email || undefined,
      });
    }

    if (request.method === 'POST') {
      const body = (await request.json()) as {
        action?: 'setup' | 'login' | 'admin_reset' | 'logout';
        roleKey?: string;
        email?: string;
        password?: string;
      };

      if (body.action === 'logout') {
        const authHeader = request.headers.get('Authorization') || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
        if (token) {
          await db.prepare('DELETE FROM auth_sessions WHERE token = ?').bind(token).run();
        }
        return jsonResponse({ configured: true, ok: true });
      }

      const targetKey = (body.roleKey || 'super_admin').trim();
      const email = (body.email || '').trim().toLowerCase();
      const password = body.password || '';

      if (!password || password.length < 4) {
        return jsonResponse({ configured: true, error: 'Password must be at least 4 characters.' }, 400);
      }

      if (body.action === 'admin_reset') {
        const authorized = await verifySuperAdminBearer(db, request);
        if (!authorized) {
          return jsonResponse({ configured: true, error: 'Super Admin authentication required.' }, 401);
        }
        if (!targetKey.startsWith('shop:')) {
          return jsonResponse({ configured: true, error: 'Invalid shop key.' }, 400);
        }

        const salt = generateRandomHex(16);
        const passwordHash = await hashPassword(password, salt);
        const updatedAt = new Date().toISOString();
        await db
          .prepare(
            'INSERT OR REPLACE INTO auth_accounts (role_key, email, password_hash, salt, updated_at) VALUES (?, ?, ?, ?, ?)'
          )
          .bind(targetKey, email || null, passwordHash, salt, updatedAt)
          .run();

        return jsonResponse({ configured: true, ok: true, roleKey: targetKey, email, updatedAt });
      }

      if (body.action === 'setup') {
        if (targetKey === 'super_admin' && !email) {
          return jsonResponse({ configured: true, error: 'Super Admin email is required.' }, 400);
        }
        if (targetKey === 'super_admin' && env.SUPER_ADMIN_EMAIL && env.SUPER_ADMIN_PASSWORD) {
          return jsonResponse({ configured: true, error: 'Super Admin is already configured via environment.' }, 409);
        }

        const existing = await db
          .prepare('SELECT role_key FROM auth_accounts WHERE role_key = ?')
          .bind(targetKey)
          .all<{ role_key: string }>();

        if (existing.results.length > 0) {
          return jsonResponse({ configured: true, error: 'Account already set up. Please sign in.' }, 409);
        }

        const salt = generateRandomHex(16);
        const passwordHash = await hashPassword(password, salt);
        await db
          .prepare(
            'INSERT INTO auth_accounts (role_key, email, password_hash, salt, updated_at) VALUES (?, ?, ?, ?, ?)'
          )
          .bind(targetKey, email || null, passwordHash, salt, new Date().toISOString())
          .run();

        const token = targetKey === 'super_admin' ? await createSuperAdminSession(db) : undefined;
        return jsonResponse({ configured: true, ok: true, roleKey: targetKey, email, token });
      }

      // Login flow
      if (targetKey === 'super_admin' && env.SUPER_ADMIN_EMAIL && env.SUPER_ADMIN_PASSWORD) {
        const emailMatch = constantTimeEqual(email, env.SUPER_ADMIN_EMAIL.trim().toLowerCase());
        const passMatch = constantTimeEqual(password, env.SUPER_ADMIN_PASSWORD);
        if (!emailMatch || !passMatch) {
          return jsonResponse({ configured: true, error: 'Invalid Super Admin email or password.' }, 401);
        }
        const token = await createSuperAdminSession(db);
        return jsonResponse({ configured: true, ok: true, roleKey: targetKey, email, token });
      }

      const { results } = await db
        .prepare('SELECT role_key, email, password_hash, salt FROM auth_accounts WHERE role_key = ?')
        .bind(targetKey)
        .all<{ role_key: string; email: string | null; password_hash: string; salt: string }>();

      if (results.length === 0) {
        return jsonResponse({ configured: true, error: 'Account not initialized yet.' }, 404);
      }

      const record = results[0];
      if (targetKey === 'super_admin' && record.email) {
        if (!constantTimeEqual(email, record.email.toLowerCase())) {
          return jsonResponse({ configured: true, error: 'Invalid Super Admin email or password.' }, 401);
        }
      }

      const candidateHash = await hashPassword(password, record.salt);
      if (!constantTimeEqual(candidateHash, record.password_hash)) {
        return jsonResponse({ configured: true, error: 'Invalid email or password.' }, 401);
      }

      const token = targetKey === 'super_admin' ? await createSuperAdminSession(db) : undefined;
      return jsonResponse({ configured: true, ok: true, roleKey: targetKey, email: record.email, token });
    }

    return new Response('Method Not Allowed', { status: 405 });
  } catch (err: any) {
    return jsonResponse({ configured: true, error: err?.message || 'Auth error' }, 500);
  }
};
