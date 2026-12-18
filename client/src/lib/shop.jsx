// State toko: katalog, rancangan buket yang sedang dibuat, dan keranjang.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, store } from './api.js';
import { setCatalog, F, FM, WR, RB, SET, LAYER } from './flowers.js';
import { toast } from './fx.js';

const Ctx = createContext(null);
export const useShop = () => useContext(Ctx);

const blank = () => ({ items: [], wrap: WR[0]?.id, rib: RB[0]?.id, card: false, msg: '' });
let uid = Date.now();

const rep = (id, n) => Array(n).fill(id);
const PRESETS = {
  klasik: { items: [...rep('eucalyptus', 3), ...rep('babys-breath', 3), ...rep('mawar-merah', 7)], wrap: 'hitam', rib: 'satin-merah' },
  natural: { items: [...rep('pakis', 2), ...rep('eucalyptus', 3), ...rep('kamomil', 2), ...rep('mawar-putih', 3), ...rep('lisianthus-ungu', 2)], wrap: 'kraft', rib: 'sage' },
  cerah: { items: [...rep('pakis', 2), ...rep('eucalyptus', 2), ...rep('daisy', 3), ...rep('gerbera-oranye', 2), ...rep('matahari', 3)], wrap: 'koran', rib: 'emas' }
};

export function ShopProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [storeInfo, setStoreInfo] = useState({ wa: '', paymentOnline: false, timeSlots: [] });
  const [design, setDesign] = useState(null);
  const [sel, setSel] = useState(null);
  const [cart, setCart] = useState(() => store.get('rangkai-cart', []));
  const [cartOpen, setCartOpen] = useState(false);
  const hist = useRef([]);
  const [canUndo, setCanUndo] = useState(false);
  const pop = useRef({});
  const popT = useRef();

  // Ambil katalog dari backend
  const load = useCallback(() => {
    setError('');
    api.catalog().then(c => {
      setCatalog(c);
      setStoreInfo(c.store);
      const d = store.get('rangkai-draft', null);
      const okDraft = d && Array.isArray(d.items);
      const base = blank();
      setDesign(okDraft ? {
        ...base, ...d,
        items: d.items.filter(i => FM[i.f]?.available),
        wrap: WR.some(w => w.id === d.wrap) ? d.wrap : base.wrap,
        rib: RB.some(r => r.id === d.rib) ? d.rib : base.rib
      } : base);
      setCart(cs => cs.filter(c => c.design.items.every(i => FM[i.f])));
      setReady(true);
    }).catch(e => setError(e.message));
  }, []);
  useEffect(load, [load]);

  useEffect(() => { if (design) store.set('rangkai-draft', design); }, [design]);
  useEffect(() => { store.set('rangkai-cart', cart); }, [cart]);

  const snap = useCallback(() => {
    hist.current.push(JSON.stringify(design));
    if (hist.current.length > 60) hist.current.shift();
    setCanUndo(true);
  }, [design]);
  const clearPopSoon = () => { clearTimeout(popT.current); popT.current = setTimeout(() => { pop.current = {}; }, 1600); };

  const place = (d, f) => {
    const n = d.items.length, k = FM[f].k, ang = n * 2.39996 + (k === 'daun' ? 1.3 : 0);
    const rad = (k === 'daun' ? 62 : k === 'kecil' ? 38 : 16) + 14 * Math.sqrt(n % 14);
    const x = Math.max(92, Math.min(308, 200 + Math.cos(ang) * rad * 1.25));
    const y = Math.max(72, Math.min(292, 192 + Math.sin(ang) * rad * 0.9));
    return { id: ++uid, f, x, y, s: 1, r: Math.round((Math.random() - 0.5) * 30), l: LAYER[k] };
  };

  const addFlower = useCallback(f => {
    if (!FM[f]?.available) return false;
    if (design.items.length >= SET.maxStems) { toast(`Maksimal ${SET.maxStems} tangkai per buket`); return false; }
    snap();
    const it = place(design, f);
    pop.current[it.id] = 0;
    setDesign({ ...design, items: [...design.items, it] });
    setSel(design.items.length);
    clearPopSoon();
    return true;
  }, [design, snap]);

  const applyPreset = useCallback(key => {
    snap();
    let p = PRESETS[key];
    if (key === 'acak') {
      const pick = a => a[Math.floor(Math.random() * a.length)];
      const av = F.filter(f => f.available);
      const U = av.filter(f => f.k === 'utama'), K = av.filter(f => f.k === 'kecil'), L = av.filter(f => f.k === 'daun');
      const r = n => Math.floor(Math.random() * n);
      p = { items: [...rep(pick(L).id, 2 + r(2)), ...rep(pick(K).id, 3), ...rep(pick(U).id, 2 + r(3)), ...rep(pick(U).id, 3 + r(3))], wrap: pick(WR).id, rib: pick(RB).id };
    }
    const d = { ...design, items: [], wrap: WR.some(w => w.id === p.wrap) ? p.wrap : WR[0].id, rib: RB.some(r => r.id === p.rib) ? p.rib : RB[0].id };
    pop.current = {};
    p.items.filter(f => FM[f]?.available).forEach((f, i) => { const it = place(d, f); d.items.push(it); pop.current[it.id] = i * 70; });
    setSel(null);
    setDesign(d);
    clearPopSoon();
  }, [design, snap]);

  const update = useCallback((fn, withHistory = true) => {
    if (withHistory) snap();
    setDesign(d => fn(structuredClone(d)));
  }, [snap]);

  const undo = useCallback(() => {
    const prev = hist.current.pop();
    if (!prev) return;
    setDesign(JSON.parse(prev));
    setSel(null);
    setCanUndo(hist.current.length > 0);
  }, []);

  const value = useMemo(() => ({
    ready, error, retry: load, storeInfo,
    design, setDesign, sel, setSel, pop, snap, update, undo, canUndo,
    addFlower, applyPreset,
    cart, setCart, cartOpen, setCartOpen
  }), [ready, error, load, storeInfo, design, sel, snap, update, undo, canUndo, addFlower, applyPreset, cart, cartOpen]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
