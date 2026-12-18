import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../lib/shop.jsx';
import { SET, rp, priceOf, sizeOf, wrapOf, ribOf } from '../lib/flowers.js';
import { api, store } from '../lib/api.js';
import { Bouquet, Flower } from './Bouquet.jsx';
import { petals } from '../lib/fx.js';

const today = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };

export default function CartDrawer() {
  const { cart, setCart, cartOpen, setCartOpen, storeInfo } = useShop();
  const [view, setView] = useState('cart');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);
  const [form, setForm] = useState(() => store.get('rangkai-form', {
    name: '', wa: '', delivery: SET.delivery[0]?.id, address: '', date: '', time: '', note: '', payment: 'manual'
  }));
  useEffect(() => store.set('rangkai-form', { ...form, date: '', note: '' }), [form]);
  useEffect(() => {
    if (!cartOpen) return;
    const k = e => e.key === 'Escape' && close();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });
  const close = () => { setCartOpen(false); if (view === 'done') setTimeout(() => setView('cart'), 400); };
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const sub = cart.reduce((a, c) => a + priceOf(c.design) * c.qty, 0);
  const deliv = SET.delivery.find(d => d.id === form.delivery) || SET.delivery[0];
  const slots = storeInfo.timeSlots;
  const time = form.time || slots[0];

  const submit = async () => {
    setErr('');
    if (!form.name.trim()) return setErr('Isi nama pemesan.');
    if (!/^(\+?62|0)8\d{7,12}$/.test(form.wa.replace(/[\s-]/g, ''))) return setErr('Nomor WhatsApp belum valid, contoh 081234567890.');
    if (deliv.p > 0 && form.address.trim().length < 10) return setErr('Isi alamat penerima dengan lengkap.');
    if (!form.date) return setErr('Pilih tanggal.');
    if (form.date < today()) return setErr('Tanggal sudah lewat, pilih hari ini atau setelahnya.');
    setBusy(true);
    try {
      const res = await api.createOrder({
        customer: { name: form.name, wa: form.wa }, delivery: deliv.id, address: form.address,
        date: form.date, time, note: form.note, payment: storeInfo.paymentOnline ? form.payment : 'manual',
        bouquets: cart.map(c => ({ design: c.design, qty: c.qty }))
      });
      store.set('rangkai-last-order', { id: res.order.id, wa: form.wa });
      setDone(res); setCart([]); setView('done'); petals(36);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  let title = 'Keranjang', body, foot;
  if (view === 'cart') {
    if (!cart.length) {
      body = <div className="dempty"><Flower id="kamomil" /><p>Keranjangmu masih kosong. Rangkai buket di studio, lalu masukkan ke sini.</p></div>;
      foot = <Link className="btn" to="/rangkai" onClick={close}>Mulai merangkai</Link>;
    } else {
      body = cart.map((c, i) => (
        <div className="ci" key={c.key} style={{ animationDelay: i * 60 + 'ms' }}>
          <Bouquet design={c.design} />
          <div>
            <h3>Buket {sizeOf(c.design.items.length).toLowerCase()}</h3>
            <p>{c.design.items.length} tangkai, {wrapOf(c.design).n.toLowerCase()}, pita {ribOf(c.design).n.toLowerCase()}{c.design.card ? ', dengan kartu' : ''}</p>
            <b>{rp(priceOf(c.design))}</b>
            <div className="qty">
              <button aria-label="Kurangi" onClick={() => setCart(cart.map(x => x === c ? { ...x, qty: Math.max(1, x.qty - 1) } : x))}>−</button>
              <span>{c.qty}</span>
              <button aria-label="Tambah" onClick={() => setCart(cart.map(x => x === c ? { ...x, qty: Math.min(20, x.qty + 1) } : x))}>+</button>
              <button className="rm" onClick={() => setCart(cart.filter(x => x !== c))}>Hapus</button>
            </div>
          </div>
        </div>
      ));
      foot = <>
        <div className="line"><span>Subtotal</span><span>{rp(sub)}</span></div>
        <div className="line hint"><span>Ongkir dipilih di langkah berikutnya</span></div>
        <button className="btn" style={{ marginTop: 10 }} onClick={() => setView('form')}>Lanjut isi data pengiriman</button>
      </>;
    }
  } else if (view === 'form') {
    title = 'Pengiriman';
    body = (
      <form onSubmit={e => { e.preventDefault(); submit(); }} noValidate>
        <label className="fld">Nama pemesan<input value={form.name} onChange={set('name')} autoComplete="name" /></label>
        <label className="fld">Nomor WhatsApp<input value={form.wa} onChange={set('wa')} type="tel" inputMode="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" /></label>
        <div className="fld">Cara terima
          <div className="radio">
            {SET.delivery.map(d => <label key={d.id}><input type="radio" name="delivery" checked={form.delivery === d.id} onChange={() => setForm(f => ({ ...f, delivery: d.id }))} />{d.n}<small>{d.d}</small></label>)}
          </div>
        </div>
        {deliv.p > 0 && <label className="fld">Alamat penerima<textarea rows="3" value={form.address} onChange={set('address')} placeholder="Nama jalan, nomor rumah, kecamatan, kota" /></label>}
        <label className="fld">Tanggal<input type="date" min={today()} value={form.date} onChange={set('date')} /></label>
        <label className="fld">Jam<select value={time} onChange={set('time')}>{slots.map(s => <option key={s}>{s}</option>)}</select></label>
        {storeInfo.paymentOnline && <div className="fld">Pembayaran
          <div className="radio">
            <label><input type="radio" name="pay" checked={form.payment === 'online'} onChange={() => setForm(f => ({ ...f, payment: 'online' }))} />Bayar online<small>QRIS, e-wallet, transfer bank</small></label>
            <label><input type="radio" name="pay" checked={form.payment !== 'online'} onChange={() => setForm(f => ({ ...f, payment: 'manual' }))} />Konfirmasi via WA<small>Transfer manual atau bayar di toko</small></label>
          </div>
        </div>}
        <label className="fld">Catatan untuk florist<textarea rows="2" value={form.note} onChange={set('note')} placeholder="Opsional" /></label>
        <div className="err" role="alert">{err}</div>
      </form>
    );
    foot = <>
      <div className="line"><span>Subtotal</span><span>{rp(sub)}</span></div>
      <div className="line"><span>Ongkir</span><span>{rp(deliv.p)}</span></div>
      <div className="line big"><span>Total</span><span>{rp(sub + deliv.p)}</span></div>
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <button className="btn ghost" style={{ width: 'auto' }} onClick={() => setView('cart')}>Kembali</button>
        <button className="btn" style={{ flex: 1 }} onClick={submit} disabled={busy}>{busy ? 'Membuat pesanan…' : 'Buat pesanan'}</button>
      </div>
    </>;
  } else if (done) {
    const o = done.order;
    title = 'Pesanan dibuat';
    body = (
      <div className="done">
        <Bouquet design={o.bouquets[0].design} anim />
        <h3>Terima kasih, {o.customer.name.split(' ')[0]}.</h3>
        <span className="oid">{o.id}</span>
        <p>{done.paymentUrl ? 'Selesaikan pembayaran supaya pesananmu langsung kami proses.' : 'Florist akan mengonfirmasi pesananmu lewat WhatsApp. Simpan nomor pesanan ini untuk cek status.'}</p>
        {done.paymentError && <p className="err">{done.paymentError}</p>}
        <pre className="recap">{done.waText}</pre>
      </div>
    );
    foot = <div className="stack">
      {done.paymentUrl && <a className="btn brass" href={done.paymentUrl}>Bayar sekarang {rp(o.total)}</a>}
      {!done.paymentUrl && done.storeWa && <a className="btn" href={`https://wa.me/${done.storeWa}?text=${encodeURIComponent(done.waText)}`} target="_blank" rel="noopener noreferrer">Kirim ke WhatsApp toko</a>}
      <Link className="btn ghost" to={`/cek-pesanan?id=${o.id}`} onClick={close}>Cek status pesanan</Link>
    </div>;
  }

  return (
    <>
      <div className={'scrim' + (cartOpen ? ' on' : '')} onClick={close} />
      <aside className={'drawer' + (cartOpen ? ' on' : '')} aria-hidden={!cartOpen} aria-label="Keranjang">
        <div className="dh"><h2>{title}</h2><button className="x" onClick={close} aria-label="Tutup">×</button></div>
        <div className="db">{body}</div>
        <div className="df">{foot}</div>
      </aside>
    </>
  );
}
