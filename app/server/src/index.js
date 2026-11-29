import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { PORT, WEB_DIR } from './config.js';
import { openDb, seedIfEmpty } from './db.js';
import { AppError } from './errors.js';
import authRoutes from './routes/auth.js';
import formRoutes, { receiptRouter } from './routes/forms.js';
import adminRoutes from './routes/admin.js';
import { results } from './services/reportService.js';
import { requireAuth } from './middleware/auth.js';

export function createApp() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  app.use('/api/auth', authRoutes);
  app.use('/api/forms', formRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/receipt', receiptRouter);

  /** Published results — closed forms only, for any signed-in user. */
  app.get('/api/results/:id', requireAuth, (req, res, next) => {
    try { res.json(results(req.user, req.params.id)); } catch (e) { next(e); }
  });

  if (fs.existsSync(path.join(WEB_DIR, 'index.html'))) {
    app.use(express.static(WEB_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(WEB_DIR, 'index.html'));
    });
  }

  app.use((req, res) => res.status(404).json({ error: 'not_found', path: req.path }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof AppError) {
      return res.status(err.status).json({ error: err.code, message: err.message });
    }
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'bad_json' });
    }
    console.error('[unhandled]', err);
    res.status(500).json({ error: 'internal_error' });
  });

  return app;
}

export function boot() {
  openDb();
  seedIfEmpty();
  const app = createApp();
  return app.listen(PORT, () => {
    console.log(`voting app listening on http://localhost:${PORT}`);
  });
}

if (process.argv[1] && process.argv[1].endsWith(path.join('src', 'index.js'))) {
  boot();
}
