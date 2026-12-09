// Server-Side Authentication Handler for Cloudflare Workers + D1
// Features:
// - Salted PBKDF2 (100k SHA-256) hashing via Web Crypto API
// - D1-backed 256-bit random Bearer sessions for both Super Admin and Shop Staff
// - D1-backed brute-force IP + role rate limiting (5 failures -> 15 min lockout)
// - Server-side Tenant On-Hold enforcement

import { D1Database, jsonResponse } from './syncHandler';

export interface AuthEnv {
  DB?: D1Database;
  SUPER_ADMIN_EMAIL?: string;
  SUPER_ADMIN_PASSWORD?: string;
}

export interface VerifiedSession {
  token: string;
  roleKey: string;
  isSuperAdmin: boolean;
  shopId: string | null;
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

export const generateRandomHex = (byteLength = 16): string => {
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

export const constantTimeEqual = (a: string, b: string): boolean => {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
};

export const ensureAuthTable = async (db: D1Database) => {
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

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS auth_rate_limits (
        rate_key TEXT PRIMARY KEY,
        failures INTEGER NOT NULL DEFAULT 0,
        locked_until TEXT,
        updated_at TEXT NOT NULL
      )`
    )
    .run();
};

const getClientIp = (request: Request): string =>
  (request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown')
    .split(',')[0]
    .trim()
    .slice(0, 64);

const checkRateLimit = async (
  db: D1Database,
  rateKey: string
): Promise<{ blocked: boolean; retryAfterSec?: number }> => {
  const { results } = await db
    .prepare('SELECT failures, locked_until FROM auth_rate_limits WHERE rate_key = ?')
    .bind(rateKey)
    .all<{ failures: number; locked_until: string | null }>();

  if (results.length === 0) return { blocked: false };
  const row = results[0];
  if (row.locked_until) {
    const lockUntilMs = new Date(row.locked_until).getTime();
    if (lockUntilMs > Date.now()) {
      return {
        blocked: true,
        retryAfterSec: Math.ceil((lockUntilMs - Date.now()) / 1000),
      };
    }
    await db.prepare('DELETE FROM auth_rate_limits WHERE rate_key = ?').bind(rateKey).run();
  }
  return { blocked: false };
};

const recordFailedAttempt = async (db: D1Database, rateKey: string): Promise<void> => {
  const { results } = await db
    .prepare('SELECT failures FROM auth_rate_limits WHERE rate_key = ?')
    .bind(rateKey)
    .all<{ failures: number }>();

  const nextFailures = (results[0]?.failures || 0) + 1;
  const lockedUntil =
    nextFailures >= MAX_FAILED_ATTEMPTS
      ? new Date(Date.now() + LOCKOUT_MS).toISOString()
      : null;

  await db
    .prepare(
      'INSERT OR REPLACE INTO auth_rate_limits (rate_key, failures, locked_until, updated_at) VALUES (?, ?, ?, ?)'
    )
    .bind(rateKey, nextFailures, lockedUntil, new Date().toISOString())
    .run();
};

const clearRateLimit = async (db: D1Database, rateKey: string): Promise<void> => {
  await db.prepare('DELETE FROM auth_rate_limits WHERE rate_key = ?').bind(rateKey).run();
};

const createAuthSession = async (db: D1Database, roleKey: string): Promise<string> => {
  const token = generateRandomHex(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  await db
    .prepare('INSERT INTO auth_sessions (token, role_key, expires_at) VALUES (?, ?, ?)')
    .bind(token, roleKey, expiresAt)
    .run();
  return token;
};

export const resolveSessionFromRequest = async (
  db: D1Database,
  request: Request
): Promise<VerifiedSession | null> => {
  try {
    await ensureAuthTable(db);
    const authHeader = request.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    if (!token || token.length < 32) return null;

    const { results } = await db
      .prepare('SELECT token, role_key, expires_at FROM auth_sessions WHERE token = ?')
      .bind(token)
      .all<{ token: string; role_key: string; expires_at: string }>();

    if (results.length === 0) return null;
    const session = results[0];
    if (new Date(session.expires_at).getTime() <= Date.now()) {
      await db.prepare('DELETE FROM auth_sessions WHERE token = ?').bind(token).run();
      return null;
    }

    if (session.role_key === 'super_admin') {
      return {
        token,
        roleKey: session.role_key,
        isSuperAdmin: true,
        shopId: null,
      };
    }

    if (session.role_key.startsWith('shop:')) {
      const shopId = session.role_key.slice(5);
      // Enforce Hold lock even for active shop sessions
      const tenantCheck = await db
        .prepare('SELECT status FROM tenants WHERE id = ?')
        .bind(shopId)
        .all<{ status: string }>();
      if (tenantCheck.results[0]?.status === 'paused') {
        return null;
      }
      return {
        token,
        roleKey: session.role_key,
        isSuperAdmin: false,
        shopId,
      };
    }

    return null;
  } catch {
    return null;
  }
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
        const session = await resolveSessionFromRequest(db, request);
        if (!session?.isSuperAdmin) {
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

      const roleKey = (url.searchParams.get('roleKey') || 'super_admin').trim();
      if (roleKey !== 'super_admin' && !roleKey.startsWith('shop:')) {
        return jsonResponse({ configured: true, error: 'Invalid roleKey' }, 400);
      }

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
      let body: {
        action?: 'setup' | 'login' | 'admin_reset' | 'logout';
        roleKey?: string;
        email?: string;
        password?: string;
      };
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ configured: true, error: 'Invalid JSON request body.' }, 400);
      }

      if (body.action === 'logout') {
        const authHeader = request.headers.get('Authorization') || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
        if (token) {
          await db.prepare('DELETE FROM auth_sessions WHERE token = ?').bind(token).run();
        }
        return jsonResponse({ configured: true, ok: true });
      }

      const targetKey = (body.roleKey || 'super_admin').trim();
      if (targetKey !== 'super_admin' && !targetKey.startsWith('shop:')) {
        return jsonResponse({ configured: true, error: 'Invalid roleKey.' }, 400);
      }

      const email = (body.email || '').trim().toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';

      if (!password || password.length < 4 || password.length > 128) {
        return jsonResponse(
          { configured: true, error: 'Password must be between 4 and 128 characters.' },
          400
        );
      }

      if (email && !EMAIL_REGEX.test(email)) {
        return jsonResponse({ configured: true, error: 'Invalid email format.' }, 400);
      }

      // Server-side Hold check on shop portal actions
      if (targetKey.startsWith('shop:') && body.action !== 'admin_reset') {
        const shopId = targetKey.slice(5);
        const tenantRow = await db
          .prepare('SELECT status FROM tenants WHERE id = ?')
          .bind(shopId)
          .all<{ status: string }>();
        if (tenantRow.results[0]?.status === 'paused') {
          return jsonResponse(
            { configured: true, error: 'This shop is currently On Hold by Super Admin.' },
            403
          );
        }
      }

      if (body.action === 'admin_reset') {
        const session = await resolveSessionFromRequest(db, request);
        if (!session?.isSuperAdmin) {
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

        // Invalidate previous active sessions for that shop upon password reset
        await db.prepare('DELETE FROM auth_sessions WHERE role_key = ?').bind(targetKey).run();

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

        const token = await createAuthSession(db, targetKey);
        return jsonResponse({ configured: true, ok: true, roleKey: targetKey, email, token });
      }

      // Login flow with brute-force lockout protection
      const rateKey = `${getClientIp(request)}:${targetKey}`;
      const rateStatus = await checkRateLimit(db, rateKey);
      if (rateStatus.blocked) {
        return jsonResponse(
          {
            configured: true,
            error: `Too many failed attempts. Try again in ${Math.ceil((rateStatus.retryAfterSec || 60) / 60)} minutes.`,
          },
          429
        );
      }

      if (targetKey === 'super_admin' && env.SUPER_ADMIN_EMAIL && env.SUPER_ADMIN_PASSWORD) {
        const emailMatch = constantTimeEqual(email, env.SUPER_ADMIN_EMAIL.trim().toLowerCase());
        const passMatch = constantTimeEqual(password, env.SUPER_ADMIN_PASSWORD);
        if (!emailMatch || !passMatch) {
          await recordFailedAttempt(db, rateKey);
          return jsonResponse({ configured: true, error: 'Invalid Super Admin email or password.' }, 401);
        }
        await clearRateLimit(db, rateKey);
        const token = await createAuthSession(db, targetKey);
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
          await recordFailedAttempt(db, rateKey);
          return jsonResponse({ configured: true, error: 'Invalid Super Admin email or password.' }, 401);
        }
      }

      const candidateHash = await hashPassword(password, record.salt);
      if (!constantTimeEqual(candidateHash, record.password_hash)) {
        await recordFailedAttempt(db, rateKey);
        return jsonResponse({ configured: true, error: 'Invalid email or password.' }, 401);
      }

      await clearRateLimit(db, rateKey);
      const token = await createAuthSession(db, targetKey);
      return jsonResponse({ configured: true, ok: true, roleKey: targetKey, email: record.email, token });
    }

    return new Response('Method Not Allowed', { status: 405 });
  } catch {
    return jsonResponse({ configured: true, error: 'Authentication service error.' }, 500);
  }
};
