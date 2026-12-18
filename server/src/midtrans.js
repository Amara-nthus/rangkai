// Integrasi Midtrans Snap (opsional). Aktif kalau MIDTRANS_SERVER_KEY diisi di .env
import crypto from 'node:crypto';

const key = () => process.env.MIDTRANS_SERVER_KEY || '';
const isProd = () => process.env.MIDTRANS_PRODUCTION === 'true';
export const midtransEnabled = () => !!key();

/** Buat transaksi Snap, hasilnya link halaman pembayaran Midtrans. */
export async function createSnap({ order, lines, customer }) {
  const base = isProd() ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com';
  const baseUrl = (process.env.BASE_URL || 'http://localhost:5173').replace(/\/$/, '');
  const res = await fetch(`${base}/snap/v1/transactions`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(key() + ':').toString('base64')
    },
    body: JSON.stringify({
      transaction_details: { order_id: order.id, gross_amount: order.total },
      item_details: lines.map(l => ({ id: l.id, price: l.price, quantity: l.qty, name: l.name.slice(0, 50) })),
      customer_details: { first_name: customer.name.slice(0, 50), phone: customer.wa },
      callbacks: { finish: `${baseUrl}/cek-pesanan?id=${order.id}` }
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.redirect_url) throw new Error(data.error_messages?.join(', ') || `Midtrans error ${res.status}`);
  return data.redirect_url;
}

/** Cocokkan tanda tangan notifikasi dari Midtrans supaya tidak bisa dipalsukan. */
export function verifyNotification(body) {
  const expected = crypto.createHash('sha512')
    .update(`${body.order_id}${body.status_code}${body.gross_amount}${key()}`)
    .digest('hex');
  const got = String(body.signature_key || '');
  return got.length === expected.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected));
}

/** Ubah status transaksi Midtrans menjadi status pesanan toko. */
export function mapStatus(body) {
  const t = body.transaction_status;
  if (t === 'settlement' || (t === 'capture' && body.fraud_status !== 'challenge')) return 'dibayar';
  if (t === 'pending') return 'menunggu_pembayaran';
  if (['deny', 'cancel', 'expire', 'failure'].includes(t)) return 'dibatalkan';
  return null;
}
