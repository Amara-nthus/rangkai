// Rekap belanja: total bunga, kertas, pita, dan kartu yang dibutuhkan untuk satu tanggal.
import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { FM } from '../lib/flowers.js';
import { Flower } from '../components/Bouquet.jsx';
import { useStaff } from './FloristApp.jsx';
import { DatePager, addDays, longDate, ymd } from './common.jsx';

export default function Needs() {
  const { call } = useStaff();
  const today = ymd(new Date());
  const [date, setDate] = useState(() => addDays(today, 1));
  const [data, setData] = useState(null);
  useEffect(() => { setData(null); call(api.staff.needs, date).then(setData).catch(() => {}); }, [date, call]);
  const max = Math.max(1, ...(data?.flowers.map(f => f.qty) || [1]));

  return (
    <div className="needs">
      <div className="fhead">
        <div><h1>Belanja bunga</h1><p className="hint">Kebutuhan untuk pesanan {longDate(date)} yang belum selesai.</p></div>
        <div className="ftools">
          <DatePager date={date} setDate={setDate} today={today} />
          <button className="tb" onClick={() => window.print()} disabled={!data?.flowers.length}>Cetak</button>
        </div>
      </div>
      {!data ? <div className="loading"><div className="spin" /></div> : !data.flowers.length ? (
        <div className="panel dempty">Belum ada pesanan untuk tanggal ini.</div>
      ) : (
        <>
          <div className="stats">
            <div className="stat"><small>Pesanan</small><b>{data.orders}</b></div>
            <div className="stat"><small>Buket</small><b>{data.bouquets}</b></div>
            <div className="stat"><small>Total tangkai</small><b>{data.flowers.reduce((a, f) => a + f.qty, 0)}</b></div>
            <div className="stat"><small>Kartu ucapan</small><b>{data.cards}</b></div>
          </div>
          <div className="ngrid">
            <section className="panel">
              <h2>Bunga & daun</h2>
              <ul className="nlist">
                {data.flowers.map(f => (
                  <li key={f.id}>
                    {FM[f.id] ? <Flower id={f.id} /> : <span />}
                    <span>{f.name}</span>
                    <div className="nbar"><i style={{ width: `${(f.qty / max) * 100}%` }} /></div>
                    <b>{f.qty}</b>
                  </li>
                ))}
              </ul>
            </section>
            <div className="stack">
              <section className="panel"><h2>Kertas pembungkus</h2>
                <ul className="slist">{data.wraps.map(w => <li key={w.name}><span>{w.name}</span><b>{w.qty} lembar</b></li>)}</ul>
              </section>
              <section className="panel"><h2>Pita</h2>
                <ul className="slist">{data.ribbons.map(r => <li key={r.name}><span>{r.name}</span><b>{r.qty}</b></li>)}</ul>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
