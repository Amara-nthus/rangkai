import { useEffect, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useShop } from '../lib/shop.jsx';

export function Logo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 29V14" stroke="#2C4E3A" strokeWidth="1.6" />
      <path d="M16 22c-4 0-7-3-7-6 3 0 6 2 7 6zM16 19c3 0 6-2 6-5-3 0-5 2-6 5z" fill="#2C4E3A" />
      <circle cx="16" cy="9" r="6.5" fill="#B08A3E" />
      <circle cx="16" cy="9" r="3" fill="#E6D3A3" />
    </svg>
  );
}

export function Header() {
  const { cart, setCartOpen } = useShop();
  const n = cart.reduce((a, c) => a + c.qty, 0);
  const btn = useRef();
  const prev = useRef(n);
  useEffect(() => {
    if (n > prev.current && btn.current) {
      btn.current.classList.remove('bump'); void btn.current.offsetWidth; btn.current.classList.add('bump');
    }
    prev.current = n;
  }, [n]);
  return (
    <header className="hdr">
      <div className="wrap">
        <Link className="logo" to="/"><Logo />Rangkai</Link>
        <nav>
          <NavLink to="/" end>Beranda</NavLink>
          <NavLink to="/rangkai" id="navStudio">Rangkai buket</NavLink>
          <NavLink to="/katalog">Katalog</NavLink>
          <NavLink to="/cek-pesanan">Cek pesanan</NavLink>
        </nav>
        <button ref={btn} className="cartBtn" id="cartBtn" onClick={() => setCartOpen(true)} aria-label={`Buka keranjang, ${n} buket`}>
          Keranjang <b>{n}</b>
        </button>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <Link className="logo" to="/"><Logo />Rangkai</Link>
        <nav><Link to="/rangkai">Rangkai buket</Link><Link to="/katalog">Katalog</Link><Link to="/cek-pesanan">Cek pesanan</Link></nav>
        <span>© {new Date().getFullYear()} Rangkai Florist. Harga di katalog adalah contoh.</span>
      </div>
    </footer>
  );
}
