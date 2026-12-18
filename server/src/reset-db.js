// Hapus database LOKAL lalu isi ulang katalog dari seed.json.  Jalankan: npm run reset-db
// (Tidak menyentuh database Turso di cloud.)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.env.TURSO_DATABASE_URL) {
  console.error('TURSO_DATABASE_URL terisi. reset-db hanya untuk database lokal, jadi dibatalkan.');
  process.exit(1);
}
const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, '..', 'data', 'rangkai.db');
for (const f of [file, file + '-wal', file + '-shm']) fs.rmSync(f, { force: true });
const { init } = await import('./db.js');
await init();
console.log('Database lokal dibuat ulang:', file);
