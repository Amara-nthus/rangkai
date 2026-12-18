// Area florist: dibuka lewat subdomain florist (mis. florist.rangkai.com / rangkai-florist.vercel.app)
// atau lewat localhost:5173/florist saat development.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { api, store } from '../lib/api.js';
import { setCatalog } from '../lib/flowers.js';
import { toast } from '../lib/fx.js';
import { Logo } from '../components/Layout.jsx';
import Board from './Board.jsx';
import Schedule from './Schedule.jsx';
import Needs from './Needs.jsx';
import { Overview, CatalogAdmin, Team } from './Owner.jsx';
import './florist.css';

const Ctx = createContext(null);
export const useStaff = () => useContext(Ctx);

function Login({ onIn }) {
  const [username, setU] = useState('');
  const [password, setP] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async e => {
    e.preventDefault(); setBusy(true); setErr('');
    try { onIn(await api.staff.login(username, password)); }
    catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <div className="flogin">
      <div className="flogin-art" aria-hidden="true">
        <Logo />
        <p>Ruang kerja florist</p>
      </div>
      <form onSubmit={go}>
        <h1>Masuk</h1>
        <p className="hint">Khusus tim Rangkai. Akun dibuat oleh pemilik toko.</p>
        <label className="fld">Username<input value={username} onChange={e => setU(e.target.value)} autoComplete="username" autoCapitalize="none" autoFocus /></label>
        <label className="fld">Password<input type="password" value={password} onChange={e => setP(e.target.value)} autoComplete="current-password" /></label>
        <div className="err" role="alert">{err}</div>
        <button className="btn" style={{ width: '100%' }} disabled={busy || !username || !password}>{busy ? 'Memeriksa…' : 'Masuk'}</button>
      </form>
    </div>
  );
}

const NAV = [
  ['/', 'Papan kerja', 'all'],
  ['/jadwal', 'Jadwal', 'all'],
  ['/belanja', 'Belanja bunga', 'all'],
  ['/ringkasan', 'Ringkasan', 'owner'],
  ['/katalog', 'Katalog & harga', 'owner'],
  ['/tim', 'Tim', 'owner']
];

export default function FloristApp() {
  const [token, setToken] = useState(() => store.get('rangkai-staff', null));
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback((msg) => {
    store.set('rangkai-staff', null); setToken(null); setUser(null); setReady(false);
    if (msg) toast(msg);
  }, []);

  // Panggil API; kalau token kedaluwarsa, otomatis keluar
  const call = useCallback(async (fn, ...args) => {
    try { return await fn(token, ...args); }
    catch (e) { if (e.status === 401) logout('Sesi habis, silakan masuk lagi.'); throw e; }
  }, [token, logout]);

  useEffect(() => {
    if (!token) return;
    Promise.all([api.staff.me(token), api.staff.catalog(token)])
      .then(([me, cat]) => { setCatalog(cat); setUser(me.user); setReady(true); })
      .catch(e => { if (e.status === 401) logout(); else toast(e.message); });
  }, [token, logout]);

  useEffect(() => { document.title = 'Rangkai Florist'; }, []);

  if (!token) return <Login onIn={({ token: t, user: u }) => { store.set('rangkai-staff', t); setToken(t); setUser(u); }} />;
  if (!ready) return <div className="loading"><div className="spin" aria-label="Memuat" /></div>;

  const owner = user.role === 'owner';
  return (
    <Ctx.Provider value={{ user, owner, call }}>
      <div className="fshell">
        <aside className="fside">
          <div className="fbrand"><Logo /><span>Rangkai<small>Florist</small></span></div>
          <nav>
            {NAV.filter(n => n[2] === 'all' || owner).map(([to, label]) =>
              <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
          </nav>
          <div className="fuser">
            <span><b>{user.name}</b>{owner ? 'Pemilik' : 'Florist'}</span>
            <button className="tb" onClick={() => logout()}>Keluar</button>
          </div>
        </aside>
        <main className="fmain">
          <Routes>
            <Route path="/" element={<Board />} />
            <Route path="/jadwal" element={<Schedule />} />
            <Route path="/belanja" element={<Needs />} />
            {owner && <>
              <Route path="/ringkasan" element={<Overview />} />
              <Route path="/katalog" element={<CatalogAdmin />} />
              <Route path="/tim" element={<Team />} />
            </>}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Ctx.Provider>
  );
}
