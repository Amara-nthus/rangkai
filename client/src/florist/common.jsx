// Komponen bersama area florist: label tanggal, kartu status, detail pesanan, lembar kerja cetak.
import { useEffect, useState } from 'react';
import { rp } from '../lib/flowers.js';
import { Bouquet } from '../components/Bouquet.jsx';
import { useStaff } from './FloristApp.jsx';
import { api } from '../lib/api.js';
import { toast } from '../lib/fx.js';

/** Kolom papan kerja dan status yang masuk ke tiap kolom */
export const COLUMNS = [
  { key: 'baru', title: 'Baru', target: 'menunggu_konfirmasi', statuses: ['menunggu_pembayaran', 'menunggu_konfirmasi', 'dibayar'] },
  { key: 'rangkai', title: 'Dirangkai', target: 'diproses', statuses: ['diproses'] },
  { key: 'kirim', title: 'Siap kirim', target: 'dikirim', statuses: ['dikirim'] },
  { key: 'selesai', title: 'Selesai', target: 'selesai', statuses: ['selesai'] }
];
export const NEXT = {
  menunggu_konfirmasi: ['diproses', 'Mulai rangkai'], dibayar: ['diproses', 'Mulai rangkai'],
  diproses: ['dikirim', 'Siap kirim'], dikirim: ['selesai', 'Tandai selesai']
};

const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
export const longDate = s => new Date(s + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });

/** "Hari ini", "Besok", "Lewat", atau tanggal singkat */
export function dayTag(date, today) {
  if (date === today) return ['Hari ini', 'today'];
  if (date === addDays(today, 1)) return ['Besok', 'soon'];
  if (date < today) return ['Lewat', 'late'];
  return [new Date(date + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }), ''];
}
export const slotShort = t => t.split(' ')[0];

export function DatePager({ date, setDate, today }) {
  return (
    <div className="pager">
      <button className="tb" onClick={() => setDate(addDays(date, -1))} aria-label="Hari sebelumnya">‹</button>
      <input type="date" value={date} onChange={e => e.target.value && setDate(e.target.value)} aria-label="Pilih tanggal" />
      <button className="tb" onClick={() => setDate(addDays(date, 1))} aria-label="Hari berikutnya">›</button>
      {date !== today && <button className="tb" onClick={() => setDate(today)}>Hari ini</button>}
    </div>
  );
}

/** Lembar kerja untuk dicetak dan ditempel di meja florist */
export function PrintSheet({ order }) {
  return (
    <div className="printsheet">
      <header><b>Rangkai</b><span>Lembar kerja {order.id}</span></header>
      <p className="ps-meta"><b>{longDate(order.delivery.date)}, {order.delivery.time}</b><br />{order.delivery.name}{order.delivery.address ? `: ${order.delivery.address}` : ''}<br />Pemesan: {order.customer.name} (+{order.customer.wa})</p>
      {order.note && <p className="ps-note">Catatan: {order.note}</p>}
      {order.bouquets.map((b, i) => (
        <section key={b.id}>
          <div className="ps-art"><Bouquet design={b.design} /></div>
          <div>
            <h2>Buket {i + 1}{b.qty > 1 ? ` × ${b.qty}` : ''}</h2>
            <table><tbody>{b.items.map(it => <tr key={it.id}><td>☐</td><td>{it.name}</td><td>{it.qty} tangkai</td></tr>)}</tbody></table>
            <p>Kertas: <b>{b.wrap}</b><br />Pita: <b>{b.ribbon}</b></p>
            {b.card && <p className="ps-card">Kartu ucapan:<br />“{b.cardMessage}”</p>}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Modal detail pesanan */
export function OrderModal({ order, statuses, onClose, onStatus }) {
  const { owner } = useStaff();
  const [st, setSt] = useState(order.status);
  useEffect(() => { setSt(order.status); }, [order.status]);
  useEffect(() => {
    const k = e => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  const next = NEXT[order.status];
  const options = Object.entries(statuses).filter(([k]) => owner || k !== 'dibatalkan');
  const wa = `https://wa.me/${order.customer.wa}?text=${encodeURIComponent(`Halo ${order.customer.name}, pesanan ${order.id} kamu sekarang: ${statuses[st]}.`)}`;
  return (
    <div className="modal" onClick={e => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label={`Pesanan ${order.id}`}>
        <div className="mhead">
          <div><h2>{order.id}</h2><span className={'badge b-' + order.status}>{order.statusLabel}</span></div>
          <button className="x" onClick={onClose} aria-label="Tutup">×</button>
        </div>
        <div className="mgrid">
          <div>
            <dl className="kv">
              <dt>Jadwal</dt><dd>{longDate(order.delivery.date)}, {order.delivery.time}</dd>
              <dt>Penerimaan</dt><dd>{order.delivery.name}</dd>
              {order.delivery.address && <><dt>Alamat</dt><dd>{order.delivery.address}</dd></>}
              <dt>Pemesan</dt><dd>{order.customer.name}</dd>
              <dt>WhatsApp</dt><dd><a href={`https://wa.me/${order.customer.wa}`} target="_blank" rel="noopener noreferrer">+{order.customer.wa}</a></dd>
              <dt>Pembayaran</dt><dd>{order.paymentMethod === 'online' ? 'Online (Midtrans)' : 'Manual / WhatsApp'}</dd>
              {owner && <><dt>Total</dt><dd>{rp(order.total)}</dd></>}
              {order.note && <><dt>Catatan</dt><dd>{order.note}</dd></>}
              {order.handledBy && <><dt>Diubah oleh</dt><dd>{order.handledBy}</dd></>}
            </dl>
            {order.status === 'menunggu_pembayaran' && <p className="warn">Pesanan ini belum dibayar. Tunggu status berubah menjadi "Sudah dibayar" sebelum dirangkai.</p>}
            <div className="actions">
              {next && <button className="btn" onClick={() => onStatus(order.id, next[0])}>{next[1]}</button>}
              <button className="btn ghost" onClick={() => window.print()}>Cetak lembar kerja</button>
              <a className="btn ghost" href={wa} target="_blank" rel="noopener noreferrer">Kabari pembeli</a>
            </div>
            <div className="fld" style={{ marginTop: 18 }}>Ubah status manual
              <div style={{ display: 'flex', gap: 8 }}>
                <select value={st} onChange={e => setSt(e.target.value)}>
                  {options.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <button className="tb" disabled={st === order.status} onClick={() => onStatus(order.id, st)}>Simpan</button>
              </div>
            </div>
          </div>
          <div>
            {order.bouquets.map((b, i) => (
              <div className="bq" key={b.id}>
                <Bouquet design={b.design} />
                <div>
                  <b>Buket {i + 1} × {b.qty}</b>
                  <ul>{b.items.map(it => <li key={it.id}>{it.name} × {it.qty}</li>)}</ul>
                  <small className="hint">{b.wrap}, pita {b.ribbon.toLowerCase()}</small>
                  {b.card && <p style={{ fontSize: 14, margin: '6px 0 0' }}>Kartu: “{b.cardMessage}”</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <PrintSheet order={order} />
    </div>
  );
}

/** Hook: muat pesanan + ubah status dengan update instan */
export function useOrders(params, { poll = 30000 } = {}) {
  const { call } = useStaff();
  const [data, setData] = useState(null);
  const key = JSON.stringify(params);
  const load = async () => {
    try { setData(await call(api.staff.orders, params)); }
    catch { /* pesan error sudah ditangani */ }
  };
  useEffect(() => {
    load();
    const t = poll && setInterval(load, poll);
    return () => clearInterval(t);
  }, [key]); // eslint-disable-line
  const setStatus = async (id, status) => {
    setData(d => d && { ...d, orders: d.orders.map(o => o.id === id ? { ...o, status, statusLabel: d.statuses[status] } : o) });
    try {
      const { order } = await call(api.staff.setStatus, id, status);
      setData(d => d && { ...d, orders: d.orders.map(o => o.id === id ? order : o) });
      return order;
    } catch (e) { toast(e.message); load(); }
  };
  return { data, reload: load, setStatus };
}
