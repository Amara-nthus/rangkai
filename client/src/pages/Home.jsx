import { Link } from 'react-router-dom';
import Hero from '../components/Hero.jsx';
import { Flower } from '../components/Bouquet.jsx';
import { F, WR } from '../lib/flowers.js';

const FITUR = [
  ['mawar-merah', 'Kamu yang merancang', 'Pilih setiap tangkai, atur posisinya, lalu pilih kertas, pita, dan kartu ucapan. Buket tidak lagi terbatas pada paket yang sudah jadi.'],
  ['eucalyptus', 'Persis seperti di layar', 'Florist menerima gambar rancanganmu lengkap dengan daftar bunganya, jadi buket dirangkai sesuai desain yang kamu buat.'],
  ['daisy', 'Harga terlihat jelas', 'Setiap tangkai punya harga sendiri. Total langsung berubah saat kamu menambah atau mengurangi bunga, tanpa biaya tersembunyi.'],
  ['lavender', 'Pesanan mudah dipantau', 'Cek status pesananmu kapan saja, dari dikonfirmasi, dirangkai, sampai diantar ke penerima.']
];

export default function Home() {
  const strip = F.filter(f => f.k !== 'daun');
  return (
    <>
      <Hero />

      <section className="sec about" id="tentang">
        <div className="wrap">
          <div className="about-top">
            <h2>Tentang Rangkai</h2>
            <div>
              <p className="lead">Rangkai adalah florist online tempat kamu merancang buket bunga sendiri, tangkai demi tangkai.</p>
              <p>Biasanya, membeli buket berarti memilih dari foto paket yang sudah ditentukan toko. Di Rangkai, kamu bebas menyusun komposisinya: bunga apa saja, berapa banyak, dan di mana letaknya. Cocok untuk hadiah wisuda, ulang tahun, anniversary, atau sekadar ucapan terima kasih.</p>
            </div>
          </div>
          <div className="fitur">
            {FITUR.map(([id, t, d]) => (
              <div key={t}>
                <Flower id={id} />
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="marquee" aria-hidden="true">
          <div>{[...strip, ...strip].map((f, i) => <span key={i}><Flower id={f.id} />{f.n}</span>)}</div>
        </div>
        <div className="wrap">
          <div className="numbers">
            <div><b>{F.length}</b><span>jenis bunga dan daun di katalog</span></div>
            <div><b>{WR.length}</b><span>pilihan kertas pembungkus</span></div>
            <div><b>3–40</b><span>tangkai per buket, sesukamu</span></div>
          </div>
        </div>
      </section>

      <section className="sec cara" id="cara">
        <div className="wrap">
          <div className="sec-head"><h2>Cara pesan</h2><p>Dari rancangan di layar sampai buket di tangan penerima.</p></div>
          <div className="steps">
            <div><h3>Pilih bunga</h3><p>Lihat katalog dan pilih bunga serta daun yang kamu suka.</p></div>
            <div><h3>Susun dan bungkus</h3><p>Atur posisi setiap tangkai di studio, pilih kertas, pita, dan tulis kartu ucapan.</p></div>
            <div><h3>Checkout</h3><p>Isi data penerima, pilih jadwal, lalu bayar online atau konfirmasi lewat WhatsApp.</p></div>
            <div><h3>Dirangkai dan diantar</h3><p>Florist merangkai sesuai rancanganmu. Pantau statusnya di halaman cek pesanan.</p></div>
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="wrap">
          <h2>Siap merangkai buket pertamamu?</h2>
          <div className="cta">
            <Link className="btn brass" to="/rangkai">Mulai merangkai</Link>
            <Link className="btn outline-light" to="/katalog">Lihat katalog</Link>
          </div>
        </div>
      </section>
    </>
  );
}
