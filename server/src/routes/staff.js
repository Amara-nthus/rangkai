// API untuk area florist. Semua route (kecuali login) wajib login.
// Peran: owner (pemilik) bisa semuanya; florist hanya mengerjakan pesanan.
import { Router } from 'express';
import { all, get, run, getCatalog } from '../db.js';
import { loadOrders, loadOrder, STATUS, todayJakarta } from '../orders.js';
import { verifyPassword, hashPassword, signToken, verifyToken } from '../auth.js';

const r = Router();
const fails = new Map(); // percobaan login gagal per IP (perlindungan sederhana)
const userOut = u => ({ id: u.id, name: u.name, username: u.username, role: u.role, active: !!u.active });

r.post('/login', async (req, res) => {
  const ip = req.ip || 'x';
  const f = fails.get(ip);
  if (f && f.until > Date.now()) return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi 5 menit lagi.' });
  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const u = username && await get('SELECT * FROM users WHERE username = ?', [username]);
  if (!u || !u.active || !verifyPassword(password, u.password_hash)) {
    const n = (f?.n || 0) + 1;
    fails.set(ip, { n, until: n >= 5 ? Date.now() + 5 * 60e3 : 0 });
    return res.status(401).json({ error: 'Username atau password salah.' });
  }
  fails.delete(ip);
  res.json({ token: signToken(u), user: userOut(u) });
});

// Cek token di setiap request
r.use(async (req, res, next) => {
  const p = verifyToken((req.headers.authorization || '').replace(/^Bearer /, ''));
  const u = p && await get('SELECT * FROM users WHERE id = ?', [p.sub]);
  if (!u || !u.active) return res.status(401).json({ error: 'Sesi habis, silakan masuk lagi.' });
  req.user = u;
  next();
});
const ownerOnly = (req, res, next) => req.user.role === 'owner' ? next() : res.status(403).json({ error: 'Hanya pemilik toko yang bisa melakukan ini.' });

r.get('/me', (req, res) => res.json({ user: userOut(req.user) }));

// ---------- Pesanan ----------
r.get('/orders', async (req, res) => {
  const { status = '', q = '', date = '', board = '' } = req.query;
  let sql = 'SELECT id FROM orders WHERE 1=1';
  const args = [];
  if (board) {
    // Papan kerja: semua yang masih berjalan + yang selesai/dibatalkan dalam 2 hari terakhir
    sql += ` AND (status NOT IN ('selesai','dibatalkan') OR updated_at >= datetime('now','-2 days'))`;
  }
  if (status && STATUS[status]) { sql += ' AND status = ?'; args.push(status); }
  if (date) { sql += ' AND delivery_date = ?'; args.push(String(date)); }
  if (q) { sql += ' AND (id LIKE ? OR customer_name LIKE ? OR customer_wa LIKE ?)'; args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  sql += date ? ' ORDER BY time_slot, created_at' : ' ORDER BY delivery_date, created_at DESC';
  sql += ' LIMIT 300';
  const ids = (await all(sql, args)).map(x => x.id);
  res.json({ orders: await loadOrders(ids), statuses: STATUS, today: todayJakarta() });
});

r.patch('/orders/:id', async (req, res) => {
  const { status } = req.body || {};
  if (!STATUS[status]) return res.status(400).json({ error: 'Status tidak dikenal.' });
  if (status === 'dibatalkan' && req.user.role !== 'owner') return res.status(403).json({ error: 'Hanya pemilik yang bisa membatalkan pesanan.' });
  const info = await run(`UPDATE orders SET status = ?, handled_by = ?, updated_at = datetime('now') WHERE id = ?`, [status, req.user.name, req.params.id]);
  if (!info.rowsAffected) return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
  res.json({ order: await loadOrder(req.params.id) });
});

// Rekap bunga yang perlu disiapkan untuk satu tanggal
r.get('/needs', async (req, res) => {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '') ? req.query.date : todayJakarta();
  const live = `o.delivery_date = ? AND o.status NOT IN ('dibatalkan','selesai')`;
  const [flowers, wraps, ribbons, count] = await Promise.all([
    all(`SELECT oi.flower_id id, oi.flower_name name, SUM(oi.qty*ob.qty) qty FROM order_items oi
         JOIN order_bouquets ob ON ob.id = oi.bouquet_id JOIN orders o ON o.id = oi.order_id
         WHERE ${live} GROUP BY oi.flower_id ORDER BY qty DESC`, [date]),
    all(`SELECT ob.wrap_name name, SUM(ob.qty) qty FROM order_bouquets ob JOIN orders o ON o.id = ob.order_id WHERE ${live} GROUP BY ob.wrap_id ORDER BY qty DESC`, [date]),
    all(`SELECT ob.ribbon_name name, SUM(ob.qty) qty FROM order_bouquets ob JOIN orders o ON o.id = ob.order_id WHERE ${live} GROUP BY ob.ribbon_id ORDER BY qty DESC`, [date]),
    get(`SELECT COUNT(DISTINCT o.id) orders, COALESCE(SUM(ob.qty),0) bouquets, COALESCE(SUM(ob.card*ob.qty),0) cards
         FROM orders o JOIN order_bouquets ob ON ob.order_id = o.id WHERE ${live}`, [date])
  ]);
  res.json({ date, flowers, wraps, ribbons, ...count });
});

r.get('/catalog', async (req, res) => res.json(await getCatalog({ all: true })));

// ---------- Khusus pemilik ----------
r.get('/stats', ownerOnly, async (req, res) => {
  const by = Object.fromEntries((await all('SELECT status, COUNT(*) n FROM orders GROUP BY status')).map(x => [x.status, x.n]));
  const paid = `status IN ('dibayar','diproses','dikirim','selesai')`;
  const [rev, month, top] = await Promise.all([
    get(`SELECT COALESCE(SUM(total),0) s FROM orders WHERE ${paid}`),
    get(`SELECT COALESCE(SUM(total),0) s, COUNT(*) n FROM orders WHERE ${paid} AND created_at >= date('now','start of month')`),
    all(`SELECT oi.flower_name name, SUM(oi.qty*ob.qty) n FROM order_items oi JOIN order_bouquets ob ON ob.id=oi.bouquet_id
         JOIN orders o ON o.id=oi.order_id WHERE o.status!='dibatalkan' GROUP BY oi.flower_id ORDER BY n DESC LIMIT 5`)
  ]);
  res.json({ byStatus: by, revenue: rev.s, monthRevenue: month.s, monthOrders: month.n, topFlowers: top });
});

const TABLES = { flowers: 'flowers', wraps: 'wraps', ribbons: 'ribbons' };
r.patch('/catalog/:type/:id', ownerOnly, async (req, res) => {
  const table = TABLES[req.params.type];
  if (!table) return res.status(404).json({ error: 'Tipe tidak dikenal.' });
  const { price, available } = req.body || {};
  const sets = [], args = [];
  if (price !== undefined) {
    const p = Math.round(+price);
    if (!Number.isFinite(p) || p < 0 || p > 10_000_000) return res.status(400).json({ error: 'Harga tidak valid.' });
    sets.push('price = ?'); args.push(p);
  }
  if (available !== undefined) { sets.push('available = ?'); args.push(available ? 1 : 0); }
  if (!sets.length) return res.status(400).json({ error: 'Tidak ada yang diubah.' });
  const info = await run(`UPDATE ${table} SET ${sets.join(', ')} WHERE id = ?`, [...args, req.params.id]);
  if (!info.rowsAffected) return res.status(404).json({ error: 'Data tidak ditemukan.' });
  res.json({ ok: true });
});

// Kelola akun tim
r.get('/users', ownerOnly, async (req, res) => res.json({ users: (await all('SELECT * FROM users ORDER BY role DESC, name')).map(userOut) }));

r.post('/users', ownerOnly, async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 60);
  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const role = req.body?.role === 'owner' ? 'owner' : 'florist';
  if (!name) return res.status(400).json({ error: 'Isi nama.' });
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) return res.status(400).json({ error: 'Username 3–30 karakter: huruf kecil, angka, titik, strip.' });
  if (password.length < 8) return res.status(400).json({ error: 'Password minimal 8 karakter.' });
  if (await get('SELECT 1 AS x FROM users WHERE username = ?', [username])) return res.status(409).json({ error: 'Username sudah dipakai.' });
  await run('INSERT INTO users (name,username,password_hash,role) VALUES (?,?,?,?)', [name, username, hashPassword(password), role]);
  res.status(201).json({ ok: true });
});

r.patch('/users/:id', ownerOnly, async (req, res) => {
  const id = +req.params.id;
  const u = await get('SELECT * FROM users WHERE id = ?', [id]);
  if (!u) return res.status(404).json({ error: 'Akun tidak ditemukan.' });
  const { active, password, role } = req.body || {};
  if (id === req.user.id && (active === false || role === 'florist')) return res.status(400).json({ error: 'Kamu tidak bisa menonaktifkan atau menurunkan akunmu sendiri.' });
  if (password !== undefined) {
    if (String(password).length < 8) return res.status(400).json({ error: 'Password minimal 8 karakter.' });
    await run('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(password), id]);
  }
  if (active !== undefined) await run('UPDATE users SET active = ? WHERE id = ?', [active ? 1 : 0, id]);
  if (role === 'owner' || role === 'florist') await run('UPDATE users SET role = ? WHERE id = ?', [role, id]);
  res.json({ ok: true });
});

export default r;
