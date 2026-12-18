import { Router } from 'express';
import crypto from 'node:crypto';
import { get, run, batch, getCatalog } from '../db.js';
import { priceBouquet } from '../pricing.js';
import { loadOrder, publicOrder, normWa, orderText, todayJakarta } from '../orders.js';
import { createSnap, midtransEnabled, verifyNotification, mapStatus } from '../midtrans.js';

const r = Router();
export const TIME_SLOTS = ['Pagi (09.00–12.00)', 'Siang (12.00–15.00)', 'Sore (15.00–18.00)'];
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, max);

// Katalog untuk halaman toko
r.get('/catalog', async (req, res) => {
  res.json({
    ...(await getCatalog()),
    store: { wa: process.env.STORE_WA || '', paymentOnline: midtransEnabled(), timeSlots: TIME_SLOTS }
  });
});

// Buat pesanan baru
r.post('/orders', async (req, res) => {
  const b = req.body || {};
  const cat = await getCatalog();
  const name = clean(b.customer?.name, 80);
  const wa = normWa(b.customer?.wa);
  const delivery = cat.settings.delivery.find(d => d.id === b.delivery);
  const address = clean(b.address, 300);
  const date = String(b.date || '');
  const time = TIME_SLOTS.includes(b.time) ? b.time : null;
  const note = clean(b.note, 300);
  const wantOnline = b.payment === 'online' && midtransEnabled();

  if (!name) return res.status(400).json({ error: 'Isi nama pemesan.' });
  if (!/^628\d{7,12}$/.test(wa)) return res.status(400).json({ error: 'Nomor WhatsApp belum valid, contoh 081234567890.' });
  if (!delivery) return res.status(400).json({ error: 'Pilih cara terima pesanan.' });
  if (delivery.p > 0 && address.length < 10) return res.status(400).json({ error: 'Isi alamat penerima dengan lengkap.' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayJakarta()) return res.status(400).json({ error: 'Pilih tanggal hari ini atau setelahnya.' });
  if (!time) return res.status(400).json({ error: 'Pilih jam pengiriman.' });
  if (!Array.isArray(b.bouquets) || !b.bouquets.length || b.bouquets.length > 10)
    return res.status(400).json({ error: 'Keranjang kosong atau terlalu banyak buket (maksimal 10).' });

  const priced = [];
  for (const x of b.bouquets) {
    const p = priceBouquet(x.design, cat);
    if (p.error) return res.status(400).json({ error: p.error });
    priced.push({ ...p, qty: Math.min(20, Math.max(1, Math.round(+x.qty || 1))) });
  }
  const subtotal = priced.reduce((a, p) => a + p.price * p.qty, 0);
  const total = subtotal + delivery.p;

  let id;
  do id = 'RK-' + crypto.randomBytes(4).readUInt32BE().toString(36).toUpperCase().padStart(6, '0').slice(-6);
  while (await get('SELECT 1 AS x FROM orders WHERE id = ?', [id]));

  // Simpan pesanan, buket, dan rincian bunga dalam satu transaksi
  const st = [[`INSERT INTO orders (id,customer_name,customer_wa,delivery_id,delivery_name,delivery_fee,address,delivery_date,time_slot,note,subtotal,total,payment_method,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id, name, wa, delivery.id, delivery.n, delivery.p, delivery.p > 0 ? address : null, date, time, note || null,
      subtotal, total, wantOnline ? 'online' : 'manual', wantOnline ? 'menunggu_pembayaran' : 'menunggu_konfirmasi']]];
  priced.forEach((p, i) => {
    const bid = `${id}-${i + 1}`;
    st.push([`INSERT INTO order_bouquets (id,order_id,position,qty,unit_price,wrap_id,wrap_name,ribbon_id,ribbon_name,card,card_message,design) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [bid, id, i + 1, p.qty, p.price, p.wrap.id, p.wrap.n, p.ribbon.id, p.ribbon.n, p.card ? 1 : 0, p.msg || null, JSON.stringify(p.design)]]);
    for (const l of p.lines) st.push([`INSERT INTO order_items (order_id,bouquet_id,flower_id,flower_name,qty,unit_price) VALUES (?,?,?,?,?,?)`, [id, bid, l.id, l.name, l.qty, l.unit]]);
  });
  await batch(st);

  let paymentUrl = null, paymentError = null;
  if (wantOnline) {
    try {
      const lines = priced.map((p, i) => ({ id: `BUKET-${i + 1}`, name: `Buket ${i + 1} (${p.design.items.length} tangkai)`, price: p.price, qty: p.qty }));
      if (delivery.p) lines.push({ id: 'ONGKIR', name: delivery.n, price: delivery.p, qty: 1 });
      paymentUrl = await createSnap({ order: { id, total }, lines, customer: { name, wa } });
      await run(`UPDATE orders SET payment_url = ? WHERE id = ?`, [paymentUrl, id]);
    } catch (e) {
      console.error('[midtrans]', e.message);
      paymentError = 'Pembayaran online sedang bermasalah. Pesanan tetap tersimpan, toko akan menghubungimu lewat WhatsApp.';
      await run(`UPDATE orders SET payment_method='manual', status='menunggu_konfirmasi' WHERE id = ?`, [id]);
    }
  }
  const order = publicOrder(await loadOrder(id));
  res.status(201).json({ order, paymentUrl, paymentError, waText: orderText(order), storeWa: process.env.STORE_WA || '' });
});

// Cek status pesanan (perlu nomor WA yang sama supaya orang lain tidak bisa mengintip)
r.get('/orders/:id', async (req, res) => {
  const o = await loadOrder(String(req.params.id).toUpperCase());
  if (!o || o.customer.wa !== normWa(req.query.wa)) return res.status(404).json({ error: 'Pesanan tidak ditemukan. Cek lagi nomor pesanan dan nomor WhatsApp.' });
  res.json({ order: publicOrder(o) });
});

// Notifikasi pembayaran dari Midtrans. Daftarkan URL ini di dashboard Midtrans:
// https://domainmu/api/payments/midtrans
r.post('/payments/midtrans', async (req, res) => {
  const body = req.body || {};
  if (!midtransEnabled() || !verifyNotification(body)) return res.status(403).json({ error: 'Signature tidak valid' });
  const status = mapStatus(body);
  const o = await get('SELECT status,total FROM orders WHERE id = ?', [body.order_id]);
  if (o && status && Math.round(+body.gross_amount) === o.total && ['menunggu_pembayaran', 'dibayar'].includes(o.status)) {
    await run(`UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?`, [status, body.order_id]);
  }
  res.json({ ok: true });
});

export default r;
