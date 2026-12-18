// Server untuk dijalankan di laptop (npm run dev / npm start).
// Di Vercel, file ini tidak dipakai; Vercel memakai api/index.js.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import app from './app.js';
import { init, DB_URL } from './db.js';

const here = path.dirname(fileURLToPath(import.meta.url));

// Mode produksi lokal: sajikan hasil build React dari client/dist
const dist = path.join(here, '..', '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const port = +process.env.PORT || 3001;
await init();
app.listen(port, () => {
  console.log(`Server Rangkai jalan di http://localhost:${port}`);
  console.log(`Database: ${DB_URL.startsWith('file:') ? DB_URL.slice(5) : 'Turso (cloud)'}`);
});
