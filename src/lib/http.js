import { verifySession } from './crypto.js';

export const COOKIE_NAME = 'cxk_session';

export const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};

/**
 * Gắn bộ Security Headers chuẩn lên mọi Response từ Worker.
 * @param {Response} response
 */
export function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(k)) headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Kiểm tra Origin chống CSRF cho các request thay đổi dữ liệu (POST/PUT/PATCH/DELETE).
 * Cho phép request không có Origin (curl/server-to-server) và same-origin/localhost.
 * @param {Request} request
 */
export function isValidCsrfOrigin(request) {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try {
    const reqUrl = new URL(request.url);
    const originUrl = new URL(origin);
    if (originUrl.origin === reqUrl.origin) return true;
    if (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1') return true;
    return false;
  } catch {
    return false;
  }
}

/**
 * Trả về JSON Response chuẩn.
 * @param {unknown} data
 * @param {number} status
 * @param {Record<string, string>} headers
 */
export function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      Pragma: 'no-cache',
      'X-Robots-Tag': 'noindex, nofollow',
      ...SECURITY_HEADERS,
      ...headers,
    },
  });
}

export function parseCookies(cookieHeader) {
  const out = {};
  for (const part of String(cookieHeader || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

/**
 * Xác thực người dùng từ HttpOnly Session Cookie + token_version.
 * @param {Request} request
 * @param {any} env
 */
export async function getAuthUser(request, env) {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[COOKIE_NAME];
  if (!token) return null;
  const secret = env.SESSION_SECRET || 'dev-local-secret-change-in-prod';
  const payload = await verifySession(token, secret);
  if (!payload || !payload.sub) return null;
  const member = await env.DB.prepare(
    'SELECT id, full_name, phone, email, member_code, sponsor_code, sponsor_name, tree_path, discount_tier, role, status, ui_mode, token_version, zalo_url, onboarding_step FROM members WHERE id = ?'
  )
    .bind(payload.sub)
    .first();
  if (!member || member.status !== 'active') return null;
  if (payload.tv !== undefined && payload.tv !== member.token_version) return null;
  return member;
}

export async function requireAuth(request, env) {
  const user = await getAuthUser(request, env);
  if (!user) {
    return { user: null, errorResponse: jsonResponse({ error: 'Vui lòng đăng nhập để tiếp tục.' }, 401) };
  }
  return { user, errorResponse: null };
}

export function isLeaderOrAdmin(user) {
  return Boolean(user && (user.role === 'leader' || user.role === 'super_admin'));
}

/**
 * Kiểm tra targetPath có nằm trong cây con đổ xuống của actorPath hay không (Khóa 1 chiều S1/S2).
 */
export function isInSubtree(actorPath, targetPath) {
  if (!actorPath || !targetPath) return false;
  return targetPath.startsWith(actorPath);
}

/**
 * Xác thực Cloudflare Turnstile khi biến môi trường TURNSTILE_SECRET_KEY được cấu hình.
 */
export async function verifyTurnstile(request, env, token) {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  const tok = String(token || '').trim();
  if (!tok) return false;
  try {
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: tok, remoteip: ip }),
    });
    const data = await res.json();
    return Boolean(data?.success);
  } catch {
    return false;
  }
}
