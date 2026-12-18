// Halaman khusus pemilik: ringkasan, katalog & harga, dan akun tim.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { KAT, rp, setCatalog } from '../lib/flowers.js';
import { Flower } from '../components/Bouquet.jsx';
import { toast } from '../lib/fx.js';
import { useStaff } from './FloristApp.jsx';

const Spin = () => <div className="loading"><div className="spin" /></div>;
const STATUS_ORDER = ['menunggu_pembayaran', 'menunggu_konfirmasi', 'dibayar', 'diproses', 'dikirim', 'selesai', 'dibatalkan'];
const LABEL = { menunggu_pembayaran: 'Menunggu bayar', menunggu_konfirmasi: 'Menunggu konfirmasi', dibayar: 'Dibayar', diproses: 'Dirangkai', dikirim: 'Dikirim', selesai: 'Selesai', dibatalkan: 'Dibatalkan' };

export function Overview() {
  const { call } = useStaff();
  const [s, setS] = useState(null);
  useEffect(() => { call(api.staff.stats).then(setS).catch(() => {}); }, [call]);
  if (!s) return <Spin />;
  const total = Object.values(s.byStatus).reduce((a, b) => a + b, 0) || 1;
  const topMax = Math.max(1, ...s.topFlowers.map(f => f.n));
  return (
    <>
      <div className="fhead"><div><h1>Ringkasan</h1><p className="hint">Pendapatan dihitung dari pesanan yang sudah dibayar atau diproses.</p></div></div>
      <div className="stats">
        <div className="stat"><small>Pendapatan bulan ini</small><b>{rp(s.monthRevenue)}</b></div>
        <div className="stat"><small>Pesanan bulan ini</small><b>{s.monthOrders}</b></div>
        <div className="stat"><small>Total pendapatan</small><b>{rp(s.revenue)}</b></div>
      </div>
      <div className="ngrid">
        <section className="panel">
          <h2>Status pesanan</h2>
          <div className="sbar">{STATUS_ORDER.filter(k => s.byStatus[k]).map(k => <i key={k} className={'b-' + k} style={{ flex: s.byStatus[k] }} title={`${LABEL[k]}: ${s.byStatus[k]}`} />)}</div>
          <ul className="slist">{STATUS_ORDER.filter(k => s.byStatus[k]).map(k => <li key={k}><span><span className={'dot b-' + k} />{LABEL[k]}</span><b>{s.byStatus[k]} <small className="hint">({Math.round((s.byStatus[k] / total) * 100)}%)</small></b></li>)}</ul>
          {!Object.keys(s.byStatus).length && <p className="hint">Belum ada pesanan.</p>}
        </section>
        <section className="panel">
          <h2>Bunga terlaris</h2>
          <ul className="nlist">{s.topFlowers.map(f => <li key={f.name}><span /><span>{f.name}</span><div className="nbar"><i style={{ width: `${(f.n / topMax) * 100}%` }} /></div><b>{f.n}</b></li>)}</ul>
          {!s.topFlowers.length && <p className="hint">Belum ada data.</p>}
        </section>
      </div>
    </>
  );
}

function Row({ type, x, icon, sub, draft, setDraft, save }) {
  const key = type + x.id, v = draft[key] ?? x.p;
  return (
    <tr>
      <td>{icon}</td>
      <td><b>{x.n}</b>{sub && <><br /><small className="hint">{sub}</small></>}</td>
      <td><input type="number" min="0" step="500" value={v} onChange={e => setDraft(d => ({ ...d, [key]: e.target.value }))} aria-label={`Harga ${x.n}`} />
        {draft[key] !== undefined && +draft[key] !== x.p && <button className="tb" style={{ marginLeft: 6 }} onClick={() => save(type, x.id, { price: +draft[key] })}>Simpan</button>}</td>
      <td><button className="switch" role="switch" aria-checked={x.available} aria-label={`${x.n} tersedia`} onClick={() => save(type, x.id, { available: !x.available })} /></td>
    </tr>
  );
}

export function CatalogAdmin() {
  const { call } = useStaff();
  const [cat, setCat] = useState(null);
  const [draft, setDraft] = useState({});
  const load = useCallback(() => call(api.staff.catalog).then(c => { setCatalog(c); setCat(c); }).catch(() => {}), [call]);
  useEffect(() => { load(); }, [load]);
  const save = async (type, id, patch) => {
    try { await call(api.staff.updateItem, type, id, patch); toast('Tersimpan.'); setDraft(d => { const n = { ...d }; delete n[type + id]; return n; }); load(); }
    catch (e) { toast(e.message); }
  };
  if (!cat) return <Spin />;
  const p = { draft, setDraft, save };
  const dot = c => <span style={{ display: 'inline-block', width: 30, height: 30, borderRadius: '50%', background: c, border: '1px solid #0002' }} />;
  const table = (title, rows) => (
    <section style={{ marginBottom: 28 }}>
      <h2 style={{ fontSize: 28, marginBottom: 10 }}>{title}</h2>
      <div className="scroll"><table className="ctable">
        <thead><tr><th></th><th>Nama</th><th>Harga (Rp)</th><th>Tersedia</th></tr></thead>
        <tbody>{rows}</tbody>
      </table></div>
    </section>
  );
  return (
    <>
      <div className="fhead"><div><h1>Katalog & harga</h1><p className="hint">Bunga yang dimatikan tampil "Habis" di toko dan tidak bisa dipesan.</p></div></div>
      {table('Bunga & daun', cat.flowers.map(f => <Row {...p} key={f.id} type="flowers" x={f} icon={<Flower id={f.id} />} sub={`${KAT[f.k]}, ${f.w.toLowerCase()}`} />))}
      {table('Kertas pembungkus', cat.wraps.map(w => <Row {...p} key={w.id} type="wraps" x={w} icon={dot(w.a)} />))}
      {table('Pita', cat.ribbons.map(r => <Row {...p} key={r.id} type="ribbons" x={r} icon={dot(r.c)} />))}
    </>
  );
}

export function Team() {
  const { call, user } = useStaff();
  const [users, setUsers] = useState(null);
  const [form, setForm] = useState({ name: '', username: '', password: '', role: 'florist' });
  const [err, setErr] = useState('');
  const [reset, setReset] = useState({});
  const load = useCallback(() => call(api.staff.users).then(d => setUsers(d.users)).catch(() => {}), [call]);
  useEffect(() => { load(); }, [load]);
  const add = async e => {
    e.preventDefault(); setErr('');
    try { await call(api.staff.addUser, form); toast(`Akun ${form.username} dibuat.`); setForm({ name: '', username: '', password: '', role: 'florist' }); load(); }
    catch (x) { setErr(x.message); }
  };
  const upd = async (id, patch, msg) => {
    try { await call(api.staff.updateUser, id, patch); toast(msg); load(); } catch (x) { toast(x.message); }
  };
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  if (!users) return <Spin />;
  return (
    <>
      <div className="fhead"><div><h1>Tim</h1><p className="hint">Florist bisa mengerjakan pesanan. Pemilik juga bisa mengatur harga, melihat pendapatan, dan mengelola akun.</p></div></div>
      <div className="ngrid">
        <section className="panel">
          <h2>Akun</h2>
          <ul className="team">
            {users.map(u => (
              <li key={u.id} className={u.active ? '' : 'off'}>
                <span className="avatar">{u.name.slice(0, 1).toUpperCase()}</span>
                <div><b>{u.name}{u.id === user.id && ' (kamu)'}</b><small>@{u.username}, {u.role === 'owner' ? 'pemilik' : 'florist'}{u.active ? '' : ', nonaktif'}</small>
                  {reset[u.id] !== undefined && (
                    <form className="reset" onSubmit={e => { e.preventDefault(); upd(u.id, { password: reset[u.id] }, 'Password diganti.'); setReset(r => { const n = { ...r }; delete n[u.id]; return n; }); }}>
                      <input type="password" placeholder="Password baru (min. 8)" value={reset[u.id]} onChange={e => setReset(r => ({ ...r, [u.id]: e.target.value }))} autoFocus />
                      <button className="tb" disabled={reset[u.id].length < 8}>Simpan</button>
                    </form>
                  )}
                </div>
                <div className="tact">
                  <button className="tb" onClick={() => setReset(r => ({ ...r, [u.id]: r[u.id] === undefined ? '' : undefined }))}>Ganti password</button>
                  {u.id !== user.id && <button className="tb" onClick={() => upd(u.id, { active: !u.active }, u.active ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.')}>{u.active ? 'Nonaktifkan' : 'Aktifkan'}</button>}
                </div>
              </li>
            ))}
          </ul>
        </section>
        <form className="panel" onSubmit={add}>
          <h2>Tambah akun</h2>
          <label className="fld">Nama<input value={form.name} onChange={set('name')} /></label>
          <label className="fld">Username<input value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value.toLowerCase().replace(/\s/g, '') }))} autoCapitalize="none" placeholder="mis. sari" /></label>
          <label className="fld">Password awal<input type="password" value={form.password} onChange={set('password')} placeholder="Minimal 8 karakter" autoComplete="new-password" /></label>
          <div className="fld">Peran
            <div className="radio">
              <label><input type="radio" name="role" checked={form.role === 'florist'} onChange={() => setForm(f => ({ ...f, role: 'florist' }))} />Florist<small>Mengerjakan pesanan</small></label>
              <label><input type="radio" name="role" checked={form.role === 'owner'} onChange={() => setForm(f => ({ ...f, role: 'owner' }))} />Pemilik<small>Akses penuh</small></label>
            </div>
          </div>
          <div className="err" role="alert">{err}</div>
          <button className="btn" style={{ width: '100%' }}>Buat akun</button>
        </form>
      </div>
    </>
  );
}
