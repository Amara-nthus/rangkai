// Jadwal: pesanan yang harus siap pada satu tanggal, dikelompokkan per jam.
import { useState } from 'react';
import { Bouquet } from '../components/Bouquet.jsx';
import { DatePager, NEXT, OrderModal, longDate, useOrders, ymd } from './common.jsx';

export default function Schedule() {
  const [date, setDate] = useState(() => ymd(new Date()));
  const { data, setStatus } = useOrders({ date });
  const [openId, setOpenId] = useState(null);
  const today = ymd(new Date());

  const orders = data?.orders.filter(o => o.status !== 'dibatalkan') || [];
  const slots = [...new Set(orders.map(o => o.delivery.time))].sort();
  const done = orders.filter(o => ['dikirim', 'selesai'].includes(o.status)).length;
  const open = data?.orders.find(o => o.id === openId);

  return (
    <>
      <div className="fhead">
        <div><h1>Jadwal</h1><p className="hint">{longDate(date)}</p></div>
        <DatePager date={date} setDate={setDate} today={today} />
      </div>
      {!data ? <div className="loading"><div className="spin" /></div> : !orders.length ? (
        <div className="panel dempty">Tidak ada pesanan untuk tanggal ini.</div>
      ) : (
        <>
          <div className="progress" aria-label={`${done} dari ${orders.length} pesanan siap`}>
            <div style={{ width: `${(done / orders.length) * 100}%` }} />
            <span>{done} dari {orders.length} pesanan siap</span>
          </div>
          {slots.map(slot => (
            <section key={slot} className="slot">
              <h2>{slot}</h2>
              {orders.filter(o => o.delivery.time === slot).map(o => {
                const next = NEXT[o.status];
                return (
                  <div className="srow" key={o.id}>
                    <button className="sbody" onClick={() => setOpenId(o.id)}>
                      <Bouquet design={o.bouquets[0].design} />
                      <div>
                        <b>{o.customer.name} <small>{o.id}</small></b>
                        <p>{o.bouquets.map((b, i) => `Buket ${i + 1}: ${b.items.map(it => `${it.name} ${it.qty}`).join(', ')}`).join(' / ')}</p>
                        <small>{o.delivery.address || 'Diambil di toko'}</small>
                      </div>
                    </button>
                    <div className="sact">
                      <span className={'badge b-' + o.status}>{o.statusLabel}</span>
                      {next && o.status !== 'menunggu_pembayaran' && <button className="tb" onClick={() => setStatus(o.id, next[0])}>{next[1]}</button>}
                    </div>
                  </div>
                );
              })}
            </section>
          ))}
        </>
      )}
      {open && <OrderModal order={open} statuses={data.statuses} onClose={() => setOpenId(null)} onStatus={setStatus} />}
    </>
  );
}
