// Efek kecil: toast, kelopak jatuh, bunga terbang ke keranjang
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let toastEl, toastT;
export function toast(text) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.setAttribute('role', 'status');
    document.body.append(toastEl);
  }
  toastEl.textContent = text;
  requestAnimationFrame(() => toastEl.classList.add('on'));
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('on'), 2600);
}

export function petals(n = 20) {
  if (reduced()) return;
  const C = ['#B08A3E', '#E6D3A3', '#DDE4D7', '#9DBDAC', '#FFFFFF', '#C98F9B'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('span');
    p.className = 'petal';
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = C[i % C.length];
    p.style.setProperty('--dx', Math.random() * 160 - 80 + 'px');
    p.style.setProperty('--r', Math.random() * 720 - 360 + 'deg');
    p.style.animationDuration = 2.2 + Math.random() * 1.8 + 's';
    p.style.animationDelay = Math.random() * 0.6 + 's';
    document.body.append(p);
    setTimeout(() => p.remove(), 4800);
  }
}

export function flyTo(fromEl, toEl) {
  if (reduced() || !fromEl || !toEl) return;
  const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'fly';
  f.innerHTML = fromEl.outerHTML;
  f.firstChild.style.cssText = 'width:100%;height:100%';
  f.style.left = a.left + a.width / 2 - 30 + 'px';
  f.style.top = a.top + a.height / 2 - 30 + 'px';
  document.body.append(f);
  const cx = Math.min(Math.max(b.left + b.width / 2, 30), innerWidth - 30);
  const cy = Math.min(Math.max(b.top + b.height / 2, 30), innerHeight - 30);
  const tx = cx - (a.left + a.width / 2), ty = cy - (a.top + a.height / 2);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    f.style.transform = `translate(${tx}px,${ty}px) scale(.4) rotate(200deg)`;
    f.style.opacity = '0';
  }));
  setTimeout(() => f.remove(), 800);
}
