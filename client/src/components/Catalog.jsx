import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../lib/shop.jsx';
import { F, FM, KAT, TINT, rp, priceOf } from '../lib/flowers.js';
import { Flower } from './Bouquet.jsx';
import { toast, flyTo } from '../lib/fx.js';

const WARNA = ['Semua', 'Merah', 'Pink', 'Putih', 'Kuning', 'Oranye', 'Ungu', 'Biru', 'Hijau'];

export default function Catalog() {
  const { addFlower, design } = useShop();
  const [w, setW] = useState('Semua');
  const [k, setK] = useState('semua');
  const list = F.filter(f => (w === 'Semua' || f.w === w) && (k === 'semua' || f.k === k));
  const add = (e, id) => {
    const svg = e.currentTarget.closest('.card').querySelector('svg');
    if (addFlower(id)) {
      flyTo(svg, document.querySelector('.buildbar') || document.getElementById('navStudio'));
      toast(`${FM[id].n} masuk ke buketmu.`);
    }
  };
  const n = design.items.length;
  return (
    <section className="sec page katalog" id="katalog">
      <div className="wrap">
        <div className="sec-head">
          <h1>Katalog bunga</h1>
          <p>Pilih bunga yang kamu suka, lalu atur posisinya di studio rangkai. Harga dihitung per tangkai sesuai yang ada di buketmu.</p>
        </div>
        <div className="chips">
          {WARNA.map(x => <button key={x} className="chip" aria-pressed={w === x} onClick={() => setW(x)}>{x}</button>)}
          <span style={{ width: 12 }} />
          {[['semua', 'Semua jenis'], ...Object.entries(KAT)].map(([key, v]) =>
            <button key={key} className="chip" aria-pressed={k === key} onClick={() => setK(key)}>{v}</button>)}
        </div>
        <div className="cgrid">
          {list.map(f => (
            <article key={f.id} className={'card' + (f.available ? '' : ' off')}>
              <div className="art" style={{ background: TINT[f.w] }}>
                <Flower id={f.id} />
                <em>{KAT[f.k]}</em>
              </div>
              <h3>{f.n}</h3>
              <p>{f.m}</p>
              <div className="row">
                <b>{rp(f.p)} <small>/ tangkai</small></b>
                <button disabled={!f.available} onClick={e => add(e, f.id)} aria-label={`Tambah ${f.n} ke buket`}>
                  {f.available ? 'Tambah' : 'Habis'}
                </button>
              </div>
            </article>
          ))}
        </div>
        {!list.length && <p className="hint">Belum ada bunga untuk filter ini.</p>}
      </div>

      {n > 0 && (
        <div className="buildbar" key={n}>
          <span><b>Buketmu: {n} tangkai</b>{rp(priceOf(design))}</span>
          <Link className="btn brass" to="/rangkai">Atur di studio</Link>
        </div>
      )}
    </section>
  );
}
