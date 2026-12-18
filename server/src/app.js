// Aplikasi Express (tanpa listen), dipakai oleh server lokal (index.js) dan Vercel (api/index.js).
import express from 'express';
import { init } from './db.js';
import publicRoutes from './routes/public.js';
import staffRoutes from './routes/staff.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '300kb' }));

// Siapkan database sebelum request pertama
app.use('/api', (req, res, next) => init().then(() => next(), next));

// Express 4 tidak menangkap error dari fungsi async, jadi dibungkus di sini
const wrap = router => {
  const guard = obj => {
    const fn = obj.handle;
    if (fn.length <= 3) obj.handle = (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  };
  for (const layer of router.stack) {
    if (layer.route) layer.route.stack.forEach(guard);
    else guard(layer);
  }
  return router;
};

app.use('/api/staff', wrap(staffRoutes));
app.use('/api', wrap(publicRoutes));
app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Data yang dikirim tidak valid.' });
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan di server.' });
});

export default app;
