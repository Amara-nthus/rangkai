import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { F, FM, LAYER, WR } from '../lib/flowers.js';
import { Bouquet } from './Bouquet.jsx';

const LAYOUT = [
  ['eucalyptus', 118, 122, -20], ['pakis', 292, 118, 25], ['eucalyptus', 302, 204, 30], ['babys-breath', 108, 196, 0],
  ['babys-breath', 274, 150, 0], ['lavender', 152, 100, -10], ['lisianthus-ungu', 246, 228, 0], ['mawar-putih', 200, 150, 0],
  ['peony-putih', 156, 178, 10], ['ranunculus-peach', 238, 182, -15], ['calla-lily', 196, 96, 0], ['mawar-peach', 150, 240, 20],
  ['kamomil', 206, 226, 0], ['mawar-putih', 268, 104, 10], ['kapas', 114, 150, 0]
];

export default function Hero() {
  const design = useMemo(() => ({
    wrap: WR.some(w => w.id === 'susu') ? 'susu' : WR[0].id, rib: 'sage', card: true, msg: '',
    items: LAYOUT.filter(([f]) => FM[f]).map(([f, x, y, r], i) => ({ id: i, f, x, y, s: 1.05, r, l: LAYER[FM[f].k] }))
  }), []);
  return (
    <section className="hero">
      <div className="wrap">
        <div>
          <h1>Buket yang kamu rancang sendiri, dirangkai oleh florist.</h1>
          <p>Pilih tangkai demi tangkai dari katalog kami, susun komposisinya di studio, lalu pesan. Yang datang persis seperti yang kamu desain.</p>
          <div className="cta">
            <Link className="btn light" to="/rangkai">Mulai merangkai</Link>
            <Link className="btn outline-light" to="/katalog">Lihat katalog</Link>
          </div>
          <div className="facts">
            <div><b>{F.length}</b>jenis bunga & daun</div>
            <div><b>{WR.length}</b>kertas pembungkus</div>
            <div><b>3 langkah</b>sampai checkout</div>
          </div>
        </div>
        <div className="hero-art">
          <Bouquet design={design} anim />
          <div className="tag"><b>{design.items.length} tangkai</b>Komposisi natural</div>
        </div>
      </div>
    </section>
  );
}
