import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, store } from '../lib/api.js';
import { rp } from '../lib/flowers.js';
import { Bouquet } from '../components/Bouquet.jsx';

const FLOW_ONLINE = ['menunggu_pembayaran', 'dibayar', 'diproses', 'dikirim', 'selesai'];
const FLOW_MANUAL = ['menunggu_konfirmasi', 'diproses', 'dikirim', 'selesai'];
const LABEL = {
  menunggu_pembayaran: 'Menunggu pembayaran', menunggu_konfirmasi: 'Menunggu konfirmasi toko', dibayar: 'Pembayaran diterima',
  diproses: 'Sedang dirangkai', dikirim: 'Diantar / siap diambil', selesai: 'Selesai'
};
const fmtDate = s => new Date(s + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function Track() {
  const [params] = useSearchParams();
  const last = store.get('rangkai-last-order', {});
  const [id, setId] = useState(params.get('id') || last.id || '');
  const [wa, setWa] = useState(params.get('id') && params.get('id') !== last.id ? '' : last.wa || '');
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const check = async e => {
    e?.preventDefault();
    if (!id.trim() || !wa.trim()) return setErr('Isi nomor pesanan dan nomor WhatsApp.');
    setBusy(true); setErr('');
    try { setOrder((await api.getOrder(id.trim(), wa)).order); }
    catch (x) { setOrder(null); setErr(x.message); }
    setBusy(false);
  };
  useEffect(() => { if (id && wa) check(); }, []); // eslint-disable-line

  const flow = order?.paymentMethod === 'online' ? FLOW_ONLINE : FLOW_MANUAL;
  const idx = order ? flow.indexOf(order.status) : -1;

  return (
    <section className="track">
      <div className="wrap grid">
        <form className="panel" onSubmit={check} noValidate>
          <h1>Cek pesanan</h1>
          <p className="hint" style={{ marginTop: 0 }}>Masukkan nomor pesanan dan nomor WhatsApp yang kamu pakai saat memesan.</p>
          <label className="fld">Nomor pesanan<input value={id} onChange={e => setId(e.target.value.toUpperCase())} placeholder="RK-XXXXXX" /></label>
          <label className="fld">Nomor WhatsApp<input value={wa} onChange={e => setWa(e.target.value)} type="tel" inputMode="tel" placeholder="08xxxxxxxxxx" /></label>
          <div className="err" role="alert">{err}</div>
          <button className="btn" style={{ width: '100%' }} disabled={busy}>{busy ? 'Mencari…' : 'Cek status'}</button>
        </form>

        {order ? (
          <div className="panel" key={order.id + order.status}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
              <h2 style={{ fontSize: 40 }}>{order.id}</h2>
              <span className={'badge b-' + order.status}>{order.statusLabel}</span>
            </div>
            {order.status === 'dibatalkan' ? <p className="err">Pesanan ini dibatalkan. Hubungi toko kalau ada pertanyaan.</p> : (
              <ol className="timeline">
                {flow.map((s, i) => <li key={s} className={i < idx ? 'done' : i === idx ? 'now' : ''}>{LABEL[s]}</li>)}
              </ol>
            )}
            {order.paymentUrl && order.status === 'menunggu_pembayaran' && <a className="btn brass" href={order.paymentUrl} style={{ marginBottom: 18 }}>Bayar sekarang {rp(order.total)}</a>}
            <dl className="kv" style={{ marginBottom: 18 }}>
              <dt>Penerimaan</dt><dd>{order.delivery.name}</dd>
              <dt>Jadwal</dt><dd>{fmtDate(order.delivery.date)}, {order.delivery.time}</dd>
              {order.delivery.address && <><dt>Alamat</dt><dd>{order.delivery.address}</dd></>}
              <dt>Total</dt><dd>{rp(order.total)}</dd>
            </dl>
            {order.bouquets.map((b, i) => (
              <div className="bq" key={b.id}>
                <Bouquet design={b.design} anim={i === 0} />
                <div>
                  <b>Buket {i + 1} × {b.qty}</b>
                  <ul>{b.items.map(it => <li key={it.id}>{it.name} × {it.qty}</li>)}</ul>
                  <small className="hint">{b.wrap}, pita {b.ribbon.toLowerCase()}{b.card ? `, kartu: "${b.cardMessage || ''}"` : ''}</small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="panel dempty"><p>Status, jadwal, dan gambar buketmu akan tampil di sini.</p></div>
        )}
      </div>
    </section>
  );
}
