import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import './styles.css';
import { ShopProvider, useShop } from './lib/shop.jsx';
import { Header, Footer } from './components/Layout.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import Home from './pages/Home.jsx';
import Studio from './components/Studio.jsx';
import Catalog from './components/Catalog.jsx';
import Track from './pages/Track.jsx';
import FloristApp from './florist/FloristApp.jsx';

function App() {
  const { ready, error, retry } = useShop();
  const { pathname } = useLocation();
  // Setiap pindah halaman, mulai dari atas
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  if (error) return (
    <div className="loading"><div style={{ textAlign: 'center' }}>
      <p>Tidak bisa memuat katalog: {error}</p>
      <p className="hint">Pastikan server backend sudah jalan (npm run dev).</p>
      <button className="btn" onClick={retry}>Coba lagi</button>
    </div></div>
  );
  if (!ready) return <div className="loading"><div className="spin" aria-label="Memuat" /></div>;
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/rangkai" element={<Studio />} />
          <Route path="/katalog" element={<Catalog />} />
          <Route path="/cek-pesanan" element={<Track />} />
          <Route path="*" element={<div className="loading"><div><h1>Halaman tidak ditemukan</h1><a className="btn" href="/">Kembali ke beranda</a></div></div>} />
        </Routes>
      </main>
      <Footer />
      <CartDrawer />
    </>
  );
}

// Area florist dibuka lewat subdomain (florist.rangkai.com / rangkai-florist.vercel.app)
// atau lewat /florist saat di localhost.
const host = location.hostname;
const floristHost = host.startsWith('florist.') || host.includes('-florist.');
const floristPath = /^\/florist(\/|$)/.test(location.pathname);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {floristHost || floristPath ? (
      <BrowserRouter basename={floristHost ? '/' : '/florist'}>
        <FloristApp />
      </BrowserRouter>
    ) : (
      <BrowserRouter>
        <ShopProvider>
          <App />
        </ShopProvider>
      </BrowserRouter>
    )}
  </StrictMode>
);
