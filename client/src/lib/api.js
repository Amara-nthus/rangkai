// Pemanggil API backend
async function req(path, { method = 'GET', body, token } = {}) {
  const res = await fetch('/api' + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Gagal menghubungi server (${res.status}).`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  catalog: () => req('/catalog'),
  createOrder: body => req('/orders', { method: 'POST', body }),
  getOrder: (id, wa) => req(`/orders/${encodeURIComponent(id)}?wa=${encodeURIComponent(wa)}`),
  staff: {
    login: (username, password) => req('/staff/login', { method: 'POST', body: { username, password } }),
    me: t => req('/staff/me', { token: t }),
    orders: (t, p = {}) => req('/staff/orders?' + new URLSearchParams(p), { token: t }),
    setStatus: (t, id, status) => req(`/staff/orders/${id}`, { method: 'PATCH', body: { status }, token: t }),
    needs: (t, date) => req(`/staff/needs?date=${date}`, { token: t }),
    catalog: t => req('/staff/catalog', { token: t }),
    stats: t => req('/staff/stats', { token: t }),
    updateItem: (t, type, id, patch) => req(`/staff/catalog/${type}/${id}`, { method: 'PATCH', body: patch, token: t }),
    users: t => req('/staff/users', { token: t }),
    addUser: (t, u) => req('/staff/users', { method: 'POST', body: u, token: t }),
    updateUser: (t, id, patch) => req(`/staff/users/${id}`, { method: 'PATCH', body: patch, token: t })
  }
};

// Penyimpanan di browser yang aman kalau localStorage tidak tersedia
export const store = {
  get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* abaikan */ } }
};
