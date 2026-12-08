// Client auth helper: uses Cloudflare Worker /api/auth + D1 when deployed,
// and falls back to local salted PBKDF2 Web Crypto verification in local preview.

const LOCAL_AUTH_KEY = 'swarna_auth_accounts_v1';

interface LocalAuthRecord {
  email: string;
  salt: string;
  passwordHash: string;
  updatedAt: string;
}

export interface ShopAuthStatus {
  roleKey: string;
  shopId: string;
  isSetup: boolean;
  email?: string;
  updatedAt?: string;
}

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

const generateSalt = (): string => {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
};

const hashPasswordLocal = async (password: string, salt: string): Promise<string> => {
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

const readLocalStore = (): Record<string, LocalAuthRecord> => {
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const writeLocalStore = (store: Record<string, LocalAuthRecord>) => {
  localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(store));
};

export async function checkAuthStatus(
  roleKey: string
): Promise<{ isSetup: boolean; emailHint?: string }> {
  try {
    const res = await fetch(`/api/auth?roleKey=${encodeURIComponent(roleKey)}`, {
      headers: { Accept: 'application/json' },
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const json = await res.json();
      if (json.configured) {
        return { isSetup: Boolean(json.isSetup), emailHint: json.emailHint };
      }
    }
  } catch {
    // Local Vite preview fallback
  }

  const store = readLocalStore();
  const rec = store[roleKey];
  return { isSetup: Boolean(rec), emailHint: rec?.email || undefined };
}

export async function setupAuthAccount(
  roleKey: string,
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string; token?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!password || password.length < 4) {
    return { ok: false, error: 'Password kam se kam 4 akshar ka hona chahiye.' };
  }
  if (roleKey === 'super_admin' && !normalizedEmail) {
    return { ok: false, error: 'Super Admin Email zaroori hai.' };
  }

  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'setup', roleKey, email: normalizedEmail, password }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = await res.json();
      if (json.configured || res.status >= 400) {
        if (!res.ok) return { ok: false, error: json.error || 'Setup failed.' };
        if (json.ok) return { ok: true, token: json.token };
      }
    }
  } catch {
    // Local Vite preview fallback
  }

  const store = readLocalStore();
  if (store[roleKey]) {
    return { ok: false, error: 'Account pehle se set hai. Kripya login karein.' };
  }
  const salt = generateSalt();
  const passwordHash = await hashPasswordLocal(password, salt);
  store[roleKey] = {
    email: normalizedEmail,
    salt,
    passwordHash,
    updatedAt: new Date().toISOString(),
  };
  writeLocalStore(store);
  return { ok: true };
}

export async function loginAuthAccount(
  roleKey: string,
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string; token?: string }> {
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', roleKey, email: normalizedEmail, password }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = await res.json();
      if (json.configured || res.status >= 400) {
        if (!res.ok) return { ok: false, error: json.error || 'Invalid credentials.' };
        if (json.ok) return { ok: true, token: json.token };
      }
    }
  } catch {
    // Local Vite preview fallback
  }

  const store = readLocalStore();
  const rec = store[roleKey];
  if (!rec) {
    return { ok: false, error: 'Account setup nahi hua hai. Pehle password set karein.' };
  }
  if (roleKey === 'super_admin' && rec.email && rec.email.toLowerCase() !== normalizedEmail) {
    return { ok: false, error: 'Galat Super Admin Email ya Password.' };
  }
  const candidateHash = await hashPasswordLocal(password, rec.salt);
  if (candidateHash !== rec.passwordHash) {
    return { ok: false, error: 'Galat Email ya Password.' };
  }
  return { ok: true };
}

export async function listShopAuthStatuses(
  superAdminToken?: string | null
): Promise<ShopAuthStatus[]> {
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (superAdminToken) {
      headers.Authorization = `Bearer ${superAdminToken}`;
    }
    const res = await fetch('/api/auth?listShops=true', { headers });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const json = await res.json();
      if (json.configured && Array.isArray(json.accounts)) {
        return json.accounts;
      }
    }
  } catch {
    // Local Vite preview fallback
  }

  const store = readLocalStore();
  return Object.entries(store)
    .filter(([key]) => key.startsWith('shop:'))
    .map(([key, rec]) => ({
      roleKey: key,
      shopId: key.replace(/^shop:/, ''),
      isSetup: true,
      email: rec.email || undefined,
      updatedAt: rec.updatedAt,
    }));
}

export async function adminResetShopPasscode(
  shopId: string,
  newPasscode: string,
  staffEmail = '',
  superAdminToken?: string | null
): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  const normalizedEmail = staffEmail.trim().toLowerCase();
  if (!newPasscode || newPasscode.length < 4) {
    return { ok: false, error: 'Naya passcode kam se kam 4 akshar ka hona chahiye.' };
  }

  const roleKey = `shop:${shopId}`;

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (superAdminToken) {
      headers.Authorization = `Bearer ${superAdminToken}`;
    }
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'admin_reset',
        roleKey,
        email: normalizedEmail,
        password: newPasscode,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = await res.json();
      if (json.configured || res.status >= 400) {
        if (!res.ok) return { ok: false, error: json.error || 'Reset failed.' };
        if (json.ok) return { ok: true, updatedAt: json.updatedAt };
      }
    }
  } catch {
    // Local Vite preview fallback
  }

  const store = readLocalStore();
  const salt = generateSalt();
  const passwordHash = await hashPasswordLocal(newPasscode, salt);
  const updatedAt = new Date().toISOString();
  store[roleKey] = {
    email: normalizedEmail,
    salt,
    passwordHash,
    updatedAt,
  };
  writeLocalStore(store);
  return { ok: true, updatedAt };
}

export async function logoutServerSession(superAdminToken?: string | null): Promise<void> {
  if (!superAdminToken) return;
  try {
    await fetch('/api/auth', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superAdminToken}`,
      },
      body: JSON.stringify({ action: 'logout' }),
    });
  } catch {
    // Ignore logout network error
  }
}
