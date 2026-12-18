// Koneksi database.
// - Di laptop: file SQLite lokal (server/data/rangkai.db)
// - Di Vercel: Turso (SQLite di cloud), lewat TURSO_DATABASE_URL & TURSO_AUTH_TOKEN
import { createClient } from '@libsql/client';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './auth.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const localFile = path.join(here, '..', 'data', 'rangkai.db');
if (process.env.VERCEL && !process.env.TURSO_DATABASE_URL)
  throw new Error('TURSO_DATABASE_URL belum diisi di Environment Variables Vercel. SQLite lokal tidak bisa dipakai di Vercel.');
export const DB_URL = process.env.TURSO_DATABASE_URL || 'file:' + localFile;
if (DB_URL.startsWith('file:')) fs.mkdirSync(path.dirname(DB_URL.slice(5)), { recursive: true });

export const client = createClient({ url: DB_URL, authToken: process.env.TURSO_AUTH_TOKEN });

const toObj = res => res.rows.map(r => Object.fromEntries(res.columns.map((c, i) => [c, r[i]])));
/** Ambil banyak baris */
export const all = async (sql, args = []) => toObj(await client.execute({ sql, args }));
/** Ambil satu baris */
export const get = async (sql, args = []) => (await all(sql, args))[0];
/** Jalankan perintah tanpa hasil baris */
export const run = (sql, args = []) => client.execute({ sql, args });
/** Jalankan beberapa perintah sekaligus dalam satu transaksi */
export const batch = stmts => client.batch(stmts.map(([sql, args = []]) => ({ sql, args })), 'write');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS flowers (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, shape TEXT NOT NULL,
  colors TEXT NOT NULL,              -- JSON array warna untuk gambar SVG
  price INTEGER NOT NULL,            -- harga per tangkai (Rupiah)
  category TEXT NOT NULL,            -- utama | kecil | daun
  color TEXT NOT NULL, meaning TEXT NOT NULL,
  available INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS wraps (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, color_a TEXT NOT NULL, color_b TEXT NOT NULL,
  pattern TEXT, price INTEGER NOT NULL, available INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS ribbons (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, color TEXT NOT NULL,
  price INTEGER NOT NULL, available INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS settings ( key TEXT PRIMARY KEY, value TEXT NOT NULL );
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL,                -- owner (pemilik) | florist
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL, customer_wa TEXT NOT NULL,
  delivery_id TEXT NOT NULL, delivery_name TEXT NOT NULL, delivery_fee INTEGER NOT NULL,
  address TEXT, delivery_date TEXT NOT NULL, time_slot TEXT NOT NULL, note TEXT,
  subtotal INTEGER NOT NULL, total INTEGER NOT NULL,
  payment_method TEXT NOT NULL,      -- online | manual
  payment_url TEXT,
  status TEXT NOT NULL,
  handled_by TEXT,                   -- nama florist yang terakhir mengubah status
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS order_bouquets (
  id TEXT PRIMARY KEY,               -- contoh: RK-ABC123-1
  order_id TEXT NOT NULL REFERENCES orders(id),
  position INTEGER NOT NULL, qty INTEGER NOT NULL, unit_price INTEGER NOT NULL,
  wrap_id TEXT NOT NULL, wrap_name TEXT NOT NULL,
  ribbon_id TEXT NOT NULL, ribbon_name TEXT NOT NULL,
  card INTEGER NOT NULL DEFAULT 0, card_message TEXT,
  design TEXT NOT NULL               -- JSON posisi setiap tangkai, untuk digambar ulang
);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id),
  bouquet_id TEXT NOT NULL REFERENCES order_bouquets(id),
  flower_id TEXT NOT NULL, flower_name TEXT NOT NULL,
  qty INTEGER NOT NULL, unit_price INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(delivery_date);
CREATE INDEX IF NOT EXISTS idx_bouquets_order ON order_bouquets(order_id);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);
`;

async function seedIfEmpty() {
  const { n } = await get('SELECT COUNT(*) AS n FROM flowers');
  if (n > 0) return;
  const seed = JSON.parse(fs.readFileSync(path.join(here, 'seed.json'), 'utf8'));
  const st = [];
  seed.flowers.forEach((f, i) => st.push([`INSERT INTO flowers (id,name,shape,colors,price,category,color,meaning,available,sort) VALUES (?,?,?,?,?,?,?,?,1,?)`,
    [f.id, f.n, f.s, JSON.stringify(f.c), f.p, f.k, f.w, f.m, i]]));
  seed.wraps.forEach((w, i) => st.push([`INSERT INTO wraps (id,name,color_a,color_b,pattern,price,sort) VALUES (?,?,?,?,?,?,?)`, [w.id, w.n, w.a, w.b, w.pat || null, w.p, i]]));
  seed.ribbons.forEach((r, i) => st.push([`INSERT INTO ribbons (id,name,color,price,sort) VALUES (?,?,?,?,?)`, [r.id, r.n, r.c, r.p, i]]));
  for (const [k, v] of Object.entries(seed.settings)) st.push([`INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)`, [k, JSON.stringify(v)]]);
  await batch(st);
  console.log('Katalog awal dimasukkan ke database.');
}

/** Buat akun pemilik pertama dari OWNER_USERNAME & OWNER_PASSWORD kalau belum ada akun sama sekali. */
async function ensureOwner() {
  const { n } = await get('SELECT COUNT(*) AS n FROM users');
  if (n > 0) return;
  const u = (process.env.OWNER_USERNAME || '').trim().toLowerCase();
  const p = process.env.OWNER_PASSWORD || '';
  if (!u || p.length < 8) {
    console.warn('Belum ada akun. Isi OWNER_USERNAME dan OWNER_PASSWORD (minimal 8 karakter) di .env, lalu restart server.');
    return;
  }
  await run('INSERT INTO users (name,username,password_hash,role) VALUES (?,?,?,?)', [process.env.OWNER_NAME || 'Pemilik', u, hashPassword(p), 'owner']);
  console.log(`Akun pemilik "${u}" dibuat.`);
}

let ready;
/** Siapkan tabel, isi katalog awal, dan akun pemilik. Aman dipanggil berkali-kali. */
export function init() {
  ready ??= (async () => {
    await client.executeMultiple(SCHEMA);
    await seedIfEmpty();
    await ensureOwner();
  })().catch(e => { ready = null; throw e; });
  return ready;
}

export async function getSettings() {
  const out = {};
  for (const r of await all('SELECT key,value FROM settings')) out[r.key] = JSON.parse(r.value);
  return out;
}

/** Katalog dalam format ringkas yang dipakai frontend. all=true ikut menampilkan kertas/pita yang dinonaktifkan. */
export async function getCatalog({ all: showAll = false } = {}) {
  const where = showAll ? '' : 'WHERE available = 1';
  const [flowers, wraps, ribbons, settings] = await Promise.all([
    all('SELECT * FROM flowers ORDER BY sort'),
    all(`SELECT * FROM wraps ${where} ORDER BY sort`),
    all(`SELECT * FROM ribbons ${where} ORDER BY sort`),
    getSettings()
  ]);
  return {
    settings,
    flowers: flowers.map(f => ({ id: f.id, n: f.name, s: f.shape, c: JSON.parse(f.colors), p: f.price, k: f.category, w: f.color, m: f.meaning, available: !!f.available })),
    wraps: wraps.map(w => ({ id: w.id, n: w.name, a: w.color_a, b: w.color_b, pat: w.pattern || undefined, p: w.price, available: !!w.available })),
    ribbons: ribbons.map(r => ({ id: r.id, n: r.name, c: r.color, p: r.price, available: !!r.available }))
  };
}
