// Runtime Security Guard, Anti-Debugging & URL Sanitization Utilities

type TamperCallback = () => void;

let tamperListeners: TamperCallback[] = [];
let guardInitialized = false;

export function registerTamperListener(cb: TamperCallback): () => void {
  tamperListeners.push(cb);
  return () => {
    tamperListeners = tamperListeners.filter((fn) => fn !== cb);
  };
}

function triggerTamperLock() {
  for (const fn of tamperListeners) {
    try {
      fn();
    } catch {
      // Ignore listener failure
    }
  }
}

export function sanitizeSafeUrl(
  rawUrl: string,
  options: { allowDataImage?: boolean } = {}
): string {
  const val = (rawUrl || '').trim();
  if (!val) return '';

  if (options.allowDataImage && /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/i.test(val)) {
    return val;
  }

  if (val.startsWith('/') && !val.startsWith('//')) {
    return val;
  }

  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeDigits(raw: string): string {
  return (raw || '').replace(/[^0-9]/g, '');
}

export function initRuntimeSecurityGuard(): void {
  if (guardInitialized || typeof window === 'undefined') return;
  guardInitialized = true;

  // Enforce hardened security only in production bundles (keeps dev/test tooling responsive)
  const isProd = Boolean(import.meta.env?.PROD);
  const host = window.location.hostname.toLowerCase();
  const isPreviewHost = host.endsWith('.run.app') || host === 'localhost' || host === '127.0.0.1';

  if (!isProd) return;

  // 1. Silence browser console output in production to prevent internal state/endpoint leakage
  const noop = () => undefined;
  try {
    console.log = noop;
    console.info = noop;
    console.debug = noop;
    console.warn = noop;
    console.table = noop;
  } catch {
    // Ignore read-only console properties
  }

  // 2. Prevent page source saving and common DevTools shortcuts
  window.addEventListener(
    'keydown',
    (e: KeyboardEvent) => {
      const key = (e.key || '').toUpperCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      const blockedF12 = e.key === 'F12';
      const blockedInspect = ctrlOrMeta && e.shiftKey && (key === 'I' || key === 'J' || key === 'C' || key === 'K');
      const blockedMacInspect = e.metaKey && e.altKey && (key === 'I' || key === 'J' || key === 'C');
      const blockedSourceOrSave = ctrlOrMeta && (key === 'U' || key === 'S');

      if (blockedF12 || blockedInspect || blockedMacInspect || blockedSourceOrSave) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );

  // 3. Disable context menu on non-editable elements in production
  window.addEventListener(
    'contextmenu',
    (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
    },
    true
  );

  // 4. Desktop-only anti-debugger timing probe on deployed domains (pure CSP-safe, zero eval/Function)
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!isPreviewHost && !isTouchDevice) {
    window.setInterval(() => {
      const start = performance.now();
      // eslint-disable-next-line no-debugger
      debugger;
      const elapsed = performance.now() - start;
      if (elapsed > 150) {
        triggerTamperLock();
      }
    }, 4000);
  }
}
