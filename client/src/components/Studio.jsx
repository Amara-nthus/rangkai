import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useShop } from '../lib/shop.jsx';
import { F, FM, WR, RB, SET, KAT, bouquetSVG, rp, priceOf, sizeOf, countOf, wrapOf, ribOf } from '../lib/flowers.js';
import { Flower } from './Bouquet.jsx';
import { toast, petals, flyTo } from '../lib/fx.js';

const PRESET_BTNS = [['klasik', 'Klasik'], ['natural', 'Natural'], ['cerah', 'Cerah'], ['acak', 'Acak']];

/** Nilai komposisi 0–5 dan satu saran perbaikan. */
function scoreOf(d) {
  const it = d.items, fs = it.map(i => FM[i.f]).filter(Boolean);
  if (!it.length) return { st: 0, tip: 'Mulai dengan memilih bunga dari daftar, atau coba gaya siap pakai seperti Klasik.' };
  let st = 0; const tips = [];
  if (it.length >= 7) st++; else tips.push('Tambah beberapa tangkai lagi supaya buket terlihat penuh.');
  if (fs.some(f => f.k === 'utama')) st++; else tips.push('Pilih satu bunga utama, seperti mawar atau lili, sebagai pusat perhatian.');
  if (fs.some(f => f.k === 'daun')) st++; else tips.push('Selipkan daun eucalyptus atau pakis supaya buket terlihat segar.');
  const cols = new Set(fs.filter(f => f.k !== 'daun').map(f => f.w));
  if (cols.size >= 2 && cols.size <= 4) st++; else tips.push(cols.size < 2 ? 'Coba padukan 2 sampai 3 warna bunga.' : 'Warnanya mulai ramai, batasi jadi 3 atau 4 warna.');
  const cx = it.reduce((a, i) => a + i.x, 0) / it.length;
  if (Math.abs(cx - 200) < 28) st++; else tips.push(`Buket agak berat ke ${cx < 200 ? 'kiri' : 'kanan'}, geser beberapa bunga ke ${cx < 200 ? 'kanan' : 'kiri'}.`);
  return { st, tip: st === 5 ? 'Komposisi, warna, dan keseimbangannya sudah pas. Buket siap dipesan.' : tips[0] };
}

function Picker() {
  const { addFlower } = useShop();
  const [cat, setCat] = useState('semua');
  const [q, setQ] = useState('');
  const list = F.filter(f => f.available && (cat === 'semua' || f.k === cat) && f.n.toLowerCase().includes(q.toLowerCase()));
  const onAdd = (e, id) => {
    const svg = e.currentTarget.querySelector('svg');
    if (addFlower(id)) flyTo(svg, document.getElementById('canvas'));
  };
  return (
    <div className="panel picker">
      <h3>Pilih bunga</h3>
      <input className="search" type="search" placeholder="Cari bunga, misalnya mawar" aria-label="Cari bunga" value={q} onChange={e => setQ(e.target.value)} />
      <div className="chips">
        {[['semua', 'Semua'], ...Object.entries(KAT)].map(([k, v]) => (
          <button key={k} className="chip" aria-pressed={cat === k} onClick={() => setCat(k)}>{v}</button>
        ))}
      </div>
      <div className="plist">
        {list.length ? list.map(f => (
          <button key={f.id} className="pitem" onClick={e => onAdd(e, f.id)} aria-label={`Tambah ${f.n}`}>
            <Flower id={f.id} />
            <span>{f.n}<small>{rp(f.p)}</small></span>
            <i aria-hidden="true">+</i>
          </button>
        )) : <p className="hint">Bunga tidak ditemukan. Coba kata lain.</p>}
      </div>
    </div>
  );
}

function Canvas() {
  const { design, sel, setSel, pop, snap, update, undo, canUndo, applyPreset, setDesign } = useShop();
  const host = useRef();
  const drag = useRef(null);
  const [dragging, setDragging] = useState(false);
  const { st, tip } = useMemo(() => scoreOf(design), [design]);
  const lastSt = useRef(st);
  useEffect(() => { if (st === 5 && lastSt.current < 5) petals(16); lastSt.current = st; }, [st]);

  const html = bouquetSVG(design, 'm', { sel, pop: pop.current });
  const toSvg = e => {
    const svg = host.current.querySelector('svg');
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  };
  const down = e => {
    const g = e.target.closest('[data-i]');
    if (!g) { setSel(null); return; }
    const i = +g.dataset.i, p = toSvg(e), it = design.items[i];
    snap();
    drag.current = { i, dx: it.x - p.x, dy: it.y - p.y };
    setSel(i); setDragging(true);
    host.current.setPointerCapture(e.pointerId);
  };
  const move = e => {
    if (!drag.current) return;
    const p = toSvg(e), { i, dx, dy } = drag.current;
    setDesign(d => {
      const items = d.items.slice();
      items[i] = { ...items[i], x: Math.max(80, Math.min(320, p.x + dx)), y: Math.max(60, Math.min(300, p.y + dy)) };
      return { ...d, items };
    });
  };
  const up = () => { drag.current = null; setDragging(false); };

  const act = a => {
    if (sel == null) return;
    if (a === 'del') { update(d => { d.items.splice(sel, 1); return d; }); setSel(null); return; }
    update(d => {
      const it = d.items[sel];
      if (a === 'smaller') it.s = Math.max(0.6, +(it.s - 0.15).toFixed(2));
      if (a === 'bigger') it.s = Math.min(1.6, +(it.s + 0.15).toFixed(2));
      if (a === 'rotate') it.r = (it.r + 30) % 360;
      if (a === 'front') it.l = Math.max(...d.items.map(x => x.l)) + 1;
      return d;
    });
  };
  useEffect(() => {
    const key = e => {
      if (sel == null || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
      const m = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key];
      if (m) {
        e.preventDefault();
        update(d => { const it = d.items[sel]; it.x = Math.max(80, Math.min(320, it.x + m[0])); it.y = Math.max(60, Math.min(300, it.y + m[1])); return d; }, false);
      }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); act('del'); }
      if (e.key === 'Escape') setSel(null);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });
  const selItem = sel != null ? design.items[sel] : null;

  return (
    <div className="stage">
      <div className="toolbar">
        {PRESET_BTNS.map(([k, v]) => <button key={k} className="tb p" onClick={() => applyPreset(k)}>{v}</button>)}
        <span className="sep" />
        <button className="tb" onClick={undo} disabled={!canUndo}>Urungkan</button>
        <button className="tb" disabled={!design.items.length} onClick={() => { update(d => ({ ...d, items: [] })); setSel(null); toast('Buket dikosongkan. Tekan Urungkan untuk mengembalikan.'); }}>Kosongkan</button>
      </div>
      <div className={'canvas' + (dragging ? ' drag' : '')} id="canvas">
        <div className="cv" ref={host} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} dangerouslySetInnerHTML={{ __html: html }} />
        {!design.items.length && <div className="empty">Buketmu masih kosong. Pilih bunga dari daftar atau mulai dari gaya siap pakai di atas.</div>}
        <div className="meter" aria-label={`Skor rangkaian ${st} dari 5`}>Komposisi<span className="st">{[0, 1, 2, 3, 4].map(i => <i key={i} className={i < st ? 'on' : ''} />)}</span></div>
        <div className="count">{design.items.length} tangkai</div>
      </div>
      <div className="selbar">
        <span>{selItem ? FM[selItem.f]?.n : 'Klik bunga di buket untuk mengaturnya'}</span>
        {[['smaller', 'Kecilkan'], ['bigger', 'Besarkan'], ['rotate', 'Putar'], ['front', 'Ke depan'], ['del', 'Hapus']].map(([a, l]) =>
          <button key={a} className="tb" disabled={!selItem} onClick={() => act(a)}>{l}</button>)}
      </div>
      <div className="tip" aria-live="polite">{tip}</div>
    </div>
  );
}

function Options() {
  const { design, update, setDesign, cart, setCart } = useShop();
  const counts = countOf(design);
  const w = wrapOf(design), r = ribOf(design);
  const ok = design.items.length >= SET.minStems;
  const addToCart = () => {
    setCart([...cart, { key: Date.now(), design: structuredClone(design), qty: 1 }]);
    flyTo(document.querySelector('#canvas svg'), document.getElementById('cartBtn'));
    petals(10);
    toast('Buket masuk keranjang. Kamu bisa merangkai buket lain.');
  };
  const swatch = x => x.pat === 'd' ? `radial-gradient(circle,#fff 2px,transparent 2.5px) 0 0/9px 9px,${x.a}`
    : x.pat === 'n' ? `repeating-linear-gradient(0deg,${x.a} 0 3px,#cfc4ac 3px 4px)` : `linear-gradient(135deg,${x.a} 50%,${x.b} 50%)`;
  return (
    <div className="opts">
      <div className="panel">
        <h3>Kertas pembungkus</h3>
        <div className="sw">
          {WR.map(x => <button key={x.id} className="swb" aria-pressed={design.wrap === x.id} onClick={() => design.wrap !== x.id && update(d => ({ ...d, wrap: x.id }))}>
            <i style={{ background: swatch(x) }} />{x.n}<small>{rp(x.p)}</small></button>)}
        </div>
      </div>
      <div className="panel">
        <h3>Pita</h3>
        <div className="sw">
          {RB.map(x => <button key={x.id} className="swb" aria-pressed={design.rib === x.id} onClick={() => design.rib !== x.id && update(d => ({ ...d, rib: x.id }))}>
            <i style={{ background: x.c }} />{x.n}<small>{rp(x.p)}</small></button>)}
        </div>
      </div>
      <div className="panel">
        <h3>Kartu ucapan</h3>
        <label className="cardt"><input type="checkbox" checked={design.card} onChange={e => update(d => ({ ...d, card: e.target.checked }))} /> Tambahkan kartu (+{rp(SET.cardPrice)})</label>
        {design.card && <>
          <textarea rows="3" maxLength={150} placeholder="Tulis ucapanmu di sini" value={design.msg} onChange={e => setDesign(d => ({ ...d, msg: e.target.value }))} autoFocus />
          <div className="hint">{design.msg.length}/150 karakter</div>
        </>}
      </div>
      <div className="panel sum">
        <h3>Ringkasan <span className="size">{sizeOf(design.items.length)}</span></h3>
        <dl>
          {Object.entries(counts).map(([f, n]) => <Fragment key={f}><dt>{FM[f]?.n} × {n}</dt><dd>{rp(FM[f]?.p * n)}</dd></Fragment>)}
          {design.items.length ? <>
            <dt>{w.n}</dt><dd>{rp(w.p)}</dd>
            <dt>Pita {r.n.toLowerCase()}</dt><dd>{rp(r.p)}</dd>
            {design.card && <><dt>Kartu ucapan</dt><dd>{rp(SET.cardPrice)}</dd></>}
          </> : <><dt>Belum ada bunga</dt><dd>–</dd></>}
        </dl>
        <div className="total"><span>Total</span><b>{rp(priceOf(design))}</b></div>
        <button className="btn brass" disabled={!ok} onClick={addToCart}>Masukkan keranjang</button>
        {!ok && <p className="hint" style={{ color: '#B9C5BA', margin: '10px 0 0' }}>Minimal {SET.minStems} tangkai untuk dipesan.</p>}
      </div>
    </div>
  );
}

export default function Studio() {
  return (
    <section className="sec page" id="studio">
      <div className="wrap">
        <div className="sec-head">
          <h1>Studio rangkai</h1>
          <p>Klik bunga untuk menambahkannya, lalu geser, perbesar, atau putar langsung di buket. Indikator komposisi membantu kamu menyusun buket yang seimbang.</p>
        </div>
        <div className="studio">
          <Picker />
          <Canvas />
          <Options />
        </div>
      </div>
    </section>
  );
}
