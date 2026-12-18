// Password & token login (tanpa library tambahan, pakai modul crypto bawaan Node).
import crypto from 'node:crypto';

/** Simpan password sebagai hash scrypt, bukan teks asli. */
export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(pw), salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(pw, stored) {
  const [alg, saltHex, hashHex] = String(stored).split('$');
  if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
  const want = Buffer.from(hashHex, 'hex');
  const got = crypto.scryptSync(String(pw), Buffer.from(saltHex, 'hex'), want.length);
  return crypto.timingSafeEqual(got, want);
}

let warned = false;
function secret() {
  const s = process.env.JWT_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.VERCEL) throw new Error('JWT_SECRET belum diisi (minimal 32 karakter) di Environment Variables Vercel.');
  if (!warned) { console.warn('Peringatan: JWT_SECRET belum diisi, memakai kunci development.'); warned = true; }
  return 'rangkai-dev-secret-jangan-dipakai-di-production-1234';
}

const b64 = s => Buffer.from(s).toString('base64url');

/** Token login (JWT HS256), berlaku 12 jam. */
export function signToken(user) {
  const header = b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64(JSON.stringify({ sub: user.id, role: user.role, exp: Math.floor(Date.now() / 1000) + 12 * 3600 }));
  const sig = crypto.createHmac('sha256', secret()).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token) {
  const [h, b, s] = String(token || '').split('.');
  if (!h || !b || !s) return null;
  const want = crypto.createHmac('sha256', secret()).update(`${h}.${b}`).digest('base64url');
  if (s.length !== want.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(want))) return null;
  try {
    const p = JSON.parse(Buffer.from(b, 'base64url').toString());
    return p.exp > Date.now() / 1000 ? p : null;
  } catch { return null; }
}
