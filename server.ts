import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { getDb } from './server/core/db';
import { seedInitialData } from './server/core/seed';
import { createAuthRouter } from './server/routes/auth';
import { createPublicRouter } from './server/routes/public';
import { createAdminRouter } from './server/routes/admin';

async function startServer() {
  const db = getDb();
  seedInitialData(db);

  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '8mb' }));

  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  app.use('/uploads', express.static(uploadsDir));

  // Dynamic SEO endpoints
  app.get('/robots.txt', (_req, res) => {
    const baseUrl = process.env.APP_URL || 'https://ulcisguvenligi.com';
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (_req, res) => {
    const baseUrl = (process.env.APP_URL || 'https://ulcisguvenligi.com').replace(/\/$/, '');
    const pages = db.prepare('SELECT slug, updated_at FROM cms_pages WHERE is_active = 1').all() as Array<{ slug: string; updated_at: string }>;
    const products = db.prepare('SELECT slug, created_at FROM products WHERE is_active = 1').all() as Array<{ slug: string; created_at: string }>;
    const urls = [
      `<url><loc>${baseUrl}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
      `<url><loc>${baseUrl}/store</loc><changefreq>daily</changefreq><priority>0.9</priority></url>`,
      `<url><loc>${baseUrl}/mevzuat</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
      ...pages.map((p) => `<url><loc>${baseUrl}/sayfa/${p.slug}</loc><changefreq>monthly</changefreq><priority>0.7</priority></url>`),
      ...products.map((pr) => `<url><loc>${baseUrl}/store/urun/${pr.slug}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`),
    ];
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
    );
  });

  // Modular API routes
  app.use('/api/auth', createAuthRouter());
  app.use('/api/admin', createAdminRouter());
  app.use('/api', createPublicRouter());

  // Frontend Vite middleware (dev) or static dist (prod)
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist/index.html'));
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`ULC İş Güvenliği server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
