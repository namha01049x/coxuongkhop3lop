// Web Crypto & Phone Normalization utilities for Cloudflare Workers + Node tests

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

/**
 * Chuẩn hóa SĐT Việt Nam về dạng `84xxxxxxxxx` để băm `phone_hash` nhất quán.
 * @param {string} rawPhone
 * @returns {string}
 */
export function normalizePhoneVN(rawPhone) {
  const digits = String(rawPhone || '').replace(/[^\d+]/g, '');
  const stripped = digits.startsWith('+') ? digits.slice(1) : digits;
  if (!stripped) return '';
  if (stripped.startsWith('84') && stripped.length >= 10) {
    return stripped;
  }
  if (stripped.startsWith('0') && stripped.length >= 9) {
    return '84' + stripped.slice(1);
  }
  return stripped;
}

/**
 * Che 4 số giữa SĐT khi hiển thị trên màn hình chung (VD: 098***1865).
 * @param {string} rawPhone
 * @returns {string}
 */
export function maskPhone(rawPhone) {
  const norm = normalizePhoneVN(rawPhone);
  if (norm.length < 7) return '***';
  const local = norm.startsWith('84') ? '0' + norm.slice(2) : norm;
  return local.slice(0, 3) + '****' + local.slice(-3);
}

/**
 * Băm SHA-256 trả về hex string.
 * @param {string} value
 * @returns {Promise<string>}
 */
export async function sha256Hex(value) {
  const buf = await crypto.subtle.digest('SHA-256', textEncoder.encode(value));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPhoneVN(rawPhone, salt = 'cxk3lop-phone-v1') {
  const norm = normalizePhoneVN(rawPhone);
  if (!norm) return '';
  return sha256Hex(`${salt}:${norm}`);
}

function toBase64Url(bytes) {
  let str = '';
  for (const b of bytes) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64) {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Băm mật khẩu bằng PBKDF2-SHA256 với salt ngẫu nhiên 16 bytes.
 * @param {string} password
 * @returns {Promise<string>}
 */
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', textEncoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    key,
    256
  );
  return `pbkdf2$${toBase64Url(salt)}$${toBase64Url(new Uint8Array(bits))}`;
}

/**
 * Xác thực mật khẩu PBKDF2.
 * @param {string} password
 * @param {string} storedHash
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const salt = fromBase64Url(parts[1]);
  const expected = parts[2];
  const key = await crypto.subtle.importKey('raw', textEncoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    key,
    256
  );
  const actual = toBase64Url(new Uint8Array(bits));
  return actual.length === expected.length && actual === expected;
}

/**
 * Ký token phiên làm việc (HMAC-SHA256) không cần lưu DB.
 * @param {object} payload
 * @param {string} secret
 * @param {number} ttlSeconds
 * @returns {Promise<string>}
 */
export async function signSession(payload, secret, ttlSeconds = 60 * 60 * 24 * 30) {
  const body = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const encoded = toBase64Url(textEncoder.encode(JSON.stringify(body)));
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, textEncoder.encode(encoded));
  return `${encoded}.${toBase64Url(new Uint8Array(sig))}`;
}

/**
 * Xác thực token phiên làm việc.
 * @param {string} token
 * @param {string} secret
 * @returns {Promise<object|null>}
 */
export async function verifySession(token, secret) {
  if (!token || !secret) return null;
  const parts = String(token).split('.');
  if (parts.length !== 2) return null;
  const [encoded, sigB64] = parts;
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const ok = await crypto.subtle.verify('HMAC', key, fromBase64Url(sigB64), textEncoder.encode(encoded));
  if (!ok) return null;
  const data = JSON.parse(textDecoder.decode(fromBase64Url(encoded)));
  if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
  return data;
}
