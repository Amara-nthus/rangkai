// Harga SELALU dihitung ulang di server dari database, jadi harga dari browser tidak dipercaya.
const clamp = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, max);

/**
 * Cek satu rancangan buket dan hitung harganya.
 * design = { items:[{f,x,y,s,r,l}], wrap, rib, card, msg }
 * cat = hasil getCatalog()
 */
export function priceBouquet(design, cat) {
  const { settings } = cat;
  const FM = Object.fromEntries(cat.flowers.map(f => [f.id, f]));
  if (!design || !Array.isArray(design.items)) return { error: 'Rancangan buket tidak valid.' };
  const n = design.items.length;
  if (n < settings.minStems) return { error: `Buket minimal ${settings.minStems} tangkai.` };
  if (n > settings.maxStems) return { error: `Buket maksimal ${settings.maxStems} tangkai.` };

  const items = [];
  for (const it of design.items) {
    const f = FM[it?.f];
    if (!f) return { error: 'Ada bunga yang tidak ada di katalog.' };
    if (!f.available) return { error: `${f.n} sedang habis. Hapus dari buket lalu coba lagi.` };
    items.push({
      f: f.id,
      x: clamp(it.x, 60, 340, 200), y: clamp(it.y, 40, 320, 200),
      s: clamp(it.s, 0.6, 1.6, 1), r: Math.round(clamp(it.r, -360, 360, 0)),
      l: Math.round(clamp(it.l, 0, 9999, 1))
    });
  }
  const wrap = cat.wraps.find(w => w.id === design.wrap);
  if (!wrap) return { error: 'Kertas pembungkus tidak tersedia.' };
  const ribbon = cat.ribbons.find(r => r.id === design.rib);
  if (!ribbon) return { error: 'Pita tidak tersedia.' };
  const card = !!design.card;
  const msg = card ? clean(design.msg, 150) : '';

  const counts = {};
  for (const it of items) counts[it.f] = (counts[it.f] || 0) + 1;
  const lines = Object.entries(counts).map(([id, qty]) => ({ id, name: FM[id].n, qty, unit: FM[id].p }));
  const price = lines.reduce((a, l) => a + l.qty * l.unit, 0) + wrap.p + ribbon.p + (card ? settings.cardPrice : 0);

  return { design: { items, wrap: wrap.id, rib: ribbon.id, card, msg }, wrap, ribbon, card, msg, lines, price };
}
