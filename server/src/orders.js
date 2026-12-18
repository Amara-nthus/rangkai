// Fungsi bersama untuk membaca pesanan dari database.
import { all } from './db.js';

export const STATUS = {
  menunggu_pembayaran: 'Menunggu pembayaran',
  menunggu_konfirmasi: 'Menunggu konfirmasi toko',
  dibayar: 'Sudah dibayar',
  diproses: 'Sedang dirangkai',
  dikirim: 'Sedang diantar / siap diambil',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan'
};

/** Nomor WA disamakan ke format 62xxxxxxxxxx. */
export const normWa = s => {
  let d = String(s || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = '62' + d.slice(1);
  if (d.startsWith('8')) d = '62' + d;
  return d;
};

/** Hari ini menurut waktu Jakarta, format YYYY-MM-DD */
export const todayJakarta = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

const qs = n => Array(n).fill('?').join(',');

/** Baca beberapa pesanan lengkap (3 query saja, berapa pun jumlah pesanannya). Urutan mengikuti ids. */
export async function loadOrders(ids) {
  if (!ids.length) return [];
  const [orders, bouquets, items] = await Promise.all([
    all(`SELECT * FROM orders WHERE id IN (${qs(ids.length)})`, ids),
    all(`SELECT * FROM order_bouquets WHERE order_id IN (${qs(ids.length)}) ORDER BY position`, ids),
    all(`SELECT * FROM order_items WHERE order_id IN (${qs(ids.length)}) ORDER BY id`, ids)
  ]);
  const byId = Object.fromEntries(orders.map(o => [o.id, o]));
  return ids.filter(id => byId[id]).map(id => {
    const o = byId[id];
    return {
      id: o.id, status: o.status, statusLabel: STATUS[o.status] || o.status,
      customer: { name: o.customer_name, wa: o.customer_wa },
      delivery: { id: o.delivery_id, name: o.delivery_name, fee: o.delivery_fee, address: o.address, date: o.delivery_date, time: o.time_slot },
      note: o.note, subtotal: o.subtotal, total: o.total,
      paymentMethod: o.payment_method, paymentUrl: o.payment_url, handledBy: o.handled_by,
      createdAt: o.created_at, updatedAt: o.updated_at,
      bouquets: bouquets.filter(b => b.order_id === id).map(b => ({
        id: b.id, qty: b.qty, unitPrice: b.unit_price,
        wrap: b.wrap_name, ribbon: b.ribbon_name, card: !!b.card, cardMessage: b.card_message,
        design: JSON.parse(b.design),
        items: items.filter(i => i.bouquet_id === b.id).map(i => ({ id: i.flower_id, name: i.flower_name, qty: i.qty, unitPrice: i.unit_price }))
      }))
    };
  });
}

export const loadOrder = async id => (await loadOrders([id]))[0] || null;

/** Untuk pembeli: data pesanan tanpa info internal toko. */
export const publicOrder = o => { const { handledBy, ...rest } = o; return rest; };

/** Teks ringkasan pesanan untuk dikirim ke WhatsApp toko. */
export function orderText(o) {
  const rp = n => 'Rp' + new Intl.NumberFormat('id-ID').format(n);
  const b = o.bouquets.map((x, i) =>
    `Buket ${i + 1} (${x.qty}x, ${rp(x.unitPrice)}/buket)\n  ${x.items.map(it => `${it.name} ${it.qty}`).join(', ')}\n  ${x.wrap}, pita ${x.ribbon.toLowerCase()}${x.card ? `\n  Kartu: "${x.cardMessage}"` : ''}`
  ).join('\n\n');
  return `Halo, saya mau konfirmasi pesanan ${o.id}\nNama: ${o.customer.name}\nWA: ${o.customer.wa}\n${o.delivery.name}${o.delivery.address ? `\nAlamat: ${o.delivery.address}` : ''}\nJadwal: ${o.delivery.date}, ${o.delivery.time}\n\n${b}\n\nOngkir: ${rp(o.delivery.fee)}\nTotal: ${rp(o.total)}${o.note ? `\nCatatan: ${o.note}` : ''}`;
}
