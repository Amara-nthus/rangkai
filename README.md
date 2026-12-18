# Rangkai: toko buket bunga online

Website toko buket bunga dengan dua area dari **satu project**:

| Area | Di laptop | Setelah deploy (contoh) |
|---|---|---|
| **Toko** untuk pembeli | http://localhost:5173 | `rangkai.vercel.app` |
| **Florist** untuk tim toko | http://localhost:5173/florist | `rangkai-florist.vercel.app` |

- **Frontend:** React 19 + Vite (`client/`)
- **Backend:** Node.js + Express (`server/`)
- **Database:** SQLite. Di laptop berupa file lokal, di Vercel memakai **Turso** (SQLite di cloud).
- **Login florist:** akun dengan peran *pemilik* atau *florist*, token JWT.

---

## 1. Menjalankan di laptop

Butuh **Node.js 22 LTS** atau lebih baru (`node -v`).

```bash
# Install semua dependency
npm run setup

# Buat file konfigurasi
cp server/.env.example server/.env      # Windows: copy server\.env.example server\.env
```

Buka `server/.env`, lalu isi minimal:

```
OWNER_USERNAME=pemilik
OWNER_PASSWORD=password-kamu-minimal-8-karakter
```

Lalu jalankan:

```bash
npm run dev
```

- Toko: http://localhost:5173
- Area florist: http://localhost:5173/florist (masuk pakai `OWNER_USERNAME` dan `OWNER_PASSWORD`)

Akun pemilik dibuat otomatis saat database masih kosong. Akun florist lain dibuat dari menu **Tim**.

> Kalau kamu memakai versi lama project ini, jalankan `npm run reset-db` sekali karena struktur tabelnya berubah. Data pesanan lokal akan dihapus.

---

## 2. Area florist

| Menu | Pemilik | Florist | Isi |
|---|:-:|:-:|---|
| Papan kerja | ✅ | ✅ | Kanban *Baru → Dirangkai → Siap kirim → Selesai*. Geser kartu atau klik tombol di kartu. |
| Jadwal | ✅ | ✅ | Pesanan per tanggal, dikelompokkan per jam kirim |
| Belanja bunga | ✅ | ✅ | Total bunga, kertas, pita, dan kartu yang dibutuhkan untuk satu tanggal, bisa dicetak |
| Ringkasan | ✅ | – | Pendapatan, status pesanan, bunga terlaris |
| Katalog & harga | ✅ | – | Ubah harga, tandai bunga habis |
| Tim | ✅ | – | Tambah akun, ganti password, nonaktifkan akun |

Klik kartu pesanan untuk melihat detail, lalu **Cetak lembar kerja**. Hasilnya satu halaman berisi gambar rancangan buket, daftar bunga dengan kotak centang, kertas, pita, dan isi kartu ucapan.

Hanya pemilik yang bisa membatalkan pesanan. Florist tidak bisa melihat total harga dan pendapatan.

**Cara website tahu harus menampilkan area florist:** di `client/src/main.jsx`, kalau alamatnya diawali `florist.` atau mengandung `-florist.`, atau path-nya `/florist`, yang ditampilkan area florist. Keamanannya tetap dijaga backend: semua `/api/staff/*` wajib login dan perannya dicek.

---

## 3. Deploy gratis ke Vercel + Turso

Semua langkah di bawah memakai paket gratis: **Vercel Hobby** (untuk penggunaan pribadi atau non-komersial) dan **Turso Free**. Kalau toko sudah dipakai jualan sungguhan, cek lagi aturan dan harga paketnya.

### Langkah A: Buat database di Turso

1. Daftar di https://turso.tech (bisa login pakai GitHub).
2. Buat database baru, misalnya bernama `rangkai`.
3. Salin dua hal ini:
   - **Database URL**, diawali `libsql://...`
   - **Auth token**, buat dari menu token database

Kalau lebih suka lewat terminal (Turso CLI):

```bash
turso db create rangkai
turso db show rangkai --url        # -> TURSO_DATABASE_URL
turso db tokens create rangkai     # -> TURSO_AUTH_TOKEN
```

Tabel dan katalog bunga akan dibuat otomatis saat website pertama kali dibuka.

### Langkah B: Upload project ke GitHub

```bash
git init
git add .
git commit -m "Rangkai pertama"
```

Buat repository baru di github.com (boleh **Private**), lalu ikuti perintah `git remote add origin ...` dan `git push` yang ditampilkan GitHub. Atau pakai aplikasi GitHub Desktop.

File `.env` dan database lokal **tidak ikut ter-upload** karena sudah ada di `.gitignore`.

### Langkah C: Hubungkan ke Vercel

1. Masuk ke https://vercel.com (login pakai GitHub).
2. **Add New → Project**, lalu pilih repository `rangkai`.
3. Biarkan *Root Directory* tetap di folder utama. Pengaturan build sudah diatur oleh `vercel.json`.
4. Buka **Environment Variables**, lalu isi:

| Nama | Isi |
|---|---|
| `TURSO_DATABASE_URL` | `libsql://...` dari Langkah A |
| `TURSO_AUTH_TOKEN` | token dari Langkah A |
| `JWT_SECRET` | teks acak, buat dengan `npm run secret` |
| `OWNER_NAME` | nama kamu |
| `OWNER_USERNAME` | username pemilik |
| `OWNER_PASSWORD` | password pemilik (minimal 8 karakter) |
| `STORE_WA` | nomor WA toko, format `62812...` (opsional) |
| `BASE_URL` | alamat toko, misalnya `https://rangkai.vercel.app` |

5. Klik **Deploy**. Setelah selesai, toko bisa dibuka di alamat yang diberikan Vercel.

### Langkah D: Pasang alamat khusus florist (gratis)

1. Di project Vercel: **Settings → Domains → Add**.
2. Masukkan alamat yang mengandung `-florist` sebelum `.vercel.app`, misalnya `rangkai-florist.vercel.app`. Kalau sudah dipakai orang, coba nama lain seperti `rangkaiku-florist.vercel.app`.
3. Buka alamat itu, maka yang tampil halaman login florist.

Kalau nanti membeli domain sendiri, tinggal tambahkan `rangkai.com` dan `florist.rangkai.com` di menu Domains yang sama. Tidak perlu mengubah kode.

### Setiap kali ada perubahan

Cukup `git add . && git commit -m "pesan" && git push`. Vercel akan deploy ulang otomatis.

---

## 4. Struktur folder

```
rangkai/
├─ vercel.json             # pengaturan deploy Vercel
├─ api/index.js            # pintu masuk backend di Vercel
├─ client/src/
│  ├─ main.jsx             # memilih tampilan toko atau florist dari alamat
│  ├─ components/ pages/   # tampilan toko
│  ├─ florist/             # tampilan florist: Board, Schedule, Needs, Owner, common
│  └─ lib/                 # gambar bunga (flowers.js), state toko, API, efek
└─ server/src/
   ├─ app.js               # aplikasi Express (dipakai lokal & Vercel)
   ├─ index.js             # server untuk laptop
   ├─ db.js                # koneksi SQLite/Turso, tabel, data awal
   ├─ auth.js              # hash password & token login
   ├─ pricing.js           # hitung harga di server
   ├─ orders.js            # baca pesanan
   └─ routes/
      ├─ public.js         # katalog, buat & cek pesanan, notifikasi Midtrans
      └─ staff.js          # login, papan kerja, jadwal, belanja, harga, tim
```

## 5. API

| Method | Endpoint | Akses |
|---|---|---|
| GET | `/api/catalog` | publik |
| POST | `/api/orders` | publik |
| GET | `/api/orders/:id?wa=` | publik, harus nomor WA yang sama |
| POST | `/api/staff/login` | publik |
| GET | `/api/staff/me`, `/api/staff/orders`, `/api/staff/needs`, `/api/staff/catalog` | florist & pemilik |
| PATCH | `/api/staff/orders/:id` | florist & pemilik (batal: pemilik saja) |
| GET | `/api/staff/stats`, `/api/staff/users` | pemilik |
| PATCH | `/api/staff/catalog/:type/:id`, `/api/staff/users/:id` | pemilik |
| POST | `/api/staff/users` | pemilik |

## 6. Kalau ada masalah

- **Halaman toko "Tidak bisa memuat katalog":** backend belum jalan. Jalankan `npm run dev` dari folder utama.
- **Tidak bisa masuk area florist di laptop:** pastikan `OWNER_USERNAME` dan `OWNER_PASSWORD` sudah terisi *sebelum* database dibuat. Kalau terlambat, jalankan `npm run reset-db` lalu `npm run dev`.
- **Error 500 setelah deploy di Vercel:** buka **Logs** di dashboard Vercel. Biasanya ada environment variable yang belum diisi, misalnya `TURSO_DATABASE_URL` atau `JWT_SECRET`. Setelah mengubah env, klik **Redeploy**.
- **Lupa password pemilik di Vercel:** buat akun pemilik lain dari menu Tim saat masih bisa login. Kalau semua akun terkunci, hapus isi tabel `users` lewat dashboard Turso. Akun pemilik dari env akan dibuat ulang saat website dibuka lagi.
