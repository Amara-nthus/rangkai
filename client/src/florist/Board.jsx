// Papan kerja ala kanban: geser kartu pesanan antar kolom untuk mengubah status.
import { useEffect, useRef, useState } from 'react';
import { Bouquet } from '../components/Bouquet.jsx';
import { toast } from '../lib/fx.js';
import { COLUMNS, NEXT, OrderModal, dayTag, slotShort, useOrders, addDays } from './common.jsx';

export default function Board() {
  const { data, setStatus } = useOrders({ board: 1 });
  const [q, setQ] = useState('');
  const [when, setWhen] = useState('semua');
  const [openId, setOpenId] = useState(null);
  const [over, setOver] = useState(null);
  const drag = useRef(null);
  const known = useRef(null);

  // Beri tahu kalau ada pesanan baru masuk
  useEffect(() => {
    if (!data) return;
    const ids = new Set(data.orders.map(o => o.id));
    if (known.current) {
      const fresh = [...ids].filter(id => !known.current.has(id));
      if (fresh.length) toast(`${fresh.length} pesanan baru masuk.`);
    }
    known.current = ids;
  }, [data]);

  if (!data) return <div className="loading"><div className="spin" /></div>;
  const { orders, statuses, today } = data;
  const list = orders.filter(o =>
    o.status !== 'dibatalkan' &&
    (when === 'semua' || (when === 'hari' ? o.delivery.date === today : o.delivery.date === addDays(today, 1))) &&
    (!q || `${o.id} ${o.customer.name}`.toLowerCase().includes(q.toLowerCase())));
  const open = orders.find(o => o.id === openId);

  const drop = col => {
    setOver(null);
    const id = drag.current; drag.current = null;
    const o = orders.find(x => x.id === id);
    if (!o || col.statuses.includes(o.status)) return;
    if (o.status === 'menunggu_pembayaran' && col.key !== 'baru') return toast('Pesanan ini belum dibayar.');
    setStatus(id, col.target);
  };

  return (
    <>
      <div className="fhead">
        <div><h1>Papan kerja</h1><p className="hint">Geser kartu ke kolom berikutnya, atau pakai tombol di kartu.</p></div>
        <div className="ftools">
          <input className="search" type="search" placeholder="Cari nomor atau nama" value={q} onChange={e => setQ(e.target.value)} />
          <div className="tabs">
            {[['semua', 'Semua'], ['hari', 'Hari ini'], ['besok', 'Besok']].map(([k, v]) =>
              <button key={k} aria-pressed={when === k} onClick={() => setWhen(k)}>{v}</button>)}
          </div>
        </div>
      </div>
      <div className="board">
        {COLUMNS.map(col => {
          const items = list.filter(o => col.statuses.includes(o.status));
          return (
            <section key={col.key} className={'col' + (over === col.key ? ' over' : '')}
              onDragOver={e => { e.preventDefault(); setOver(col.key); }}
              onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null); }}
              onDrop={() => drop(col)}>
              <h2>{col.title} <span>{items.length}</span></h2>
              <div className="cards">
                {items.map(o => {
                  const [tag, cls] = dayTag(o.delivery.date, today);
                  const next = NEXT[o.status];
                  const n = o.bouquets.reduce((a, b) => a + b.qty, 0);
                  return (
                    <article key={o.id} className="kcard" draggable
                      onDragStart={e => { drag.current = o.id; e.dataTransfer.effectAllowed = 'move'; e.currentTarget.classList.add('dragging'); }}
                      onDragEnd={e => e.currentTarget.classList.remove('dragging')}>
                      <button className="kbody" onClick={() => setOpenId(o.id)}>
                        <Bouquet design={o.bouquets[0].design} />
                        <div>
                          <span className={'day ' + cls}>{tag}, {slotShort(o.delivery.time).toLowerCase()}</span>
                          <b>{o.customer.name}</b>
                          <small>{o.id}, {n} buket, {o.delivery.id === 'ambil' ? 'diambil' : 'diantar'}</small>
                          {o.status === 'menunggu_pembayaran' && <em className="unpaid">Belum dibayar</em>}
                          {o.status === 'dibayar' && <em className="paid">Sudah dibayar</em>}
                        </div>
                      </button>
                      {next && o.status !== 'menunggu_pembayaran' &&
                        <button className="knext" onClick={() => setStatus(o.id, next[0])}>{next[1]} →</button>}
                    </article>
                  );
                })}
                {!items.length && <p className="cempty">Kosong</p>}
              </div>
            </section>
          );
        })}
      </div>
      {open && <OrderModal order={open} statuses={statuses} onClose={() => setOpenId(null)} onStatus={setStatus} />}
    </>
  );
}
