import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  createApiApp,
  injectSeoMetadataIntoHtml,
  resolveDynamicSeoMetadata,
} from './api/index.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const app = createApiApp();

function isHtmlPageRequest(req: Request): boolean {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const reqPath = req.path || '/';
  if (
    reqPath.startsWith('/api') ||
    reqPath === '/robots.txt' ||
    reqPath === '/sitemap.xml' ||
    reqPath.startsWith('/@') ||
    reqPath.startsWith('/src/') ||
    reqPath.startsWith('/assets/') ||
    reqPath.startsWith('/node_modules/')
  ) {
    return false;
  }
  const lastSegment = reqPath.split('/').pop() || '';
  if (lastSegment.includes('.')) {
    return false;
  }
  const accept = String(req.headers.accept || '');
  const ua = String(req.headers['user-agent'] || '');
  const isSocialOrSearchCrawler =
    /WhatsApp|facebookexternalhit|Facebot|Twitterbot|TelegramBot|Slackbot|LinkedInBot|Discordbot|Googlebot|bingbot/i.test(
      ua
    );
  return accept.includes('text/html') || accept === '*/*' || accept === '' || isSocialOrSearchCrawler;
}

async function getLatestMtimeMs(targetPath: string): Promise<number> {
  try {
    const stat = await fs.stat(targetPath);
    if (!stat.isDirectory()) return stat.mtimeMs;
    const entries = await fs.readdir(targetPath, { withFileTypes: true });
    let latest = stat.mtimeMs;
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const childMtime = await getLatestMtimeMs(path.join(targetPath, entry.name));
      if (childMtime > latest) latest = childMtime;
    }
    return latest;
  } catch {
    return 0;
  }
}

async function isDistFresh(distDir: string): Promise<boolean> {
  try {
    const distHtmlStat = await fs.stat(path.join(distDir, 'index.html'));
    const [srcMtime, indexMtime, viteConfigMtime] = await Promise.all([
      getLatestMtimeMs(path.resolve(__dirname, 'src')),
      getLatestMtimeMs(path.resolve(__dirname, 'index.html')),
      getLatestMtimeMs(path.resolve(__dirname, 'vite.config.ts')),
    ]);
    const latestSourceMtime = Math.max(srcMtime, indexMtime, viteConfigMtime);
    return distHtmlStat.mtimeMs >= latestSourceMtime;
  } catch {
    return false;
  }
}

async function fileExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function startServer(): Promise<void> {
  const distDir = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distDir, 'index.html');
  const forceViteDev = process.env.FORCE_VITE_DEV === '1';

  let distExists = await fileExists(distIndexPath);
  if (IS_PRODUCTION && !distExists) {
    console.warn('dist/index.html not found in production mode — building client bundle now...');
    try {
      const { build } = await import('vite');
      await build();
      distExists = await fileExists(distIndexPath);
    } catch (buildErr) {
      console.error('Auto vite build failed, falling back to Vite middleware:', buildErr);
    }
  }

  const useDistBundle =
    distExists && (IS_PRODUCTION || (!forceViteDev && (await isDistFresh(distDir))));

  if (!useDistBundle) {
    console.log('YouthCreative server mode: Vite dev middleware');
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    app.use(async (req: Request, res: Response, next: NextFunction) => {
      if (!isHtmlPageRequest(req)) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const template = await fs.readFile(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const guestParam = typeof req.query?.to === 'string' ? req.query.to : '';
        const seo = await resolveDynamicSeoMetadata(req.path, guestParam);

        if (seo.isPrivate) {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nocache');
        }
        res.setHeader('Cache-Control', 'no-store');
        const finalHtml = injectSeoMetadataIntoHtml(transformed, seo);
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').end(finalHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    const srcImagesDir = path.resolve(__dirname, 'src', 'assets', 'images');
    app.get('/src/assets/images/*', (req: Request, res: Response, next: NextFunction) => {
      if (req.query?.import !== undefined || req.query?.raw !== undefined) {
        next();
        return;
      }
      const rel = String(req.params[0] || '');
      if (!rel || !/\.(jpe?g|png|webp|avif|gif)$/i.test(rel)) {
        next();
        return;
      }
      const candidate = path.resolve(srcImagesDir, rel);
      if (!candidate.startsWith(srcImagesDir + path.sep)) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.sendFile(candidate, (err) => {
        if (err && !res.headersSent) next();
      });
    });

    app.use(vite.middlewares);
  } else {
    console.log(
      IS_PRODUCTION
        ? 'YouthCreative server mode: production dist/'
        : 'YouthCreative server mode: fresh dist/ bundle (lightweight preview)'
    );
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        index: false,
        immutable: true,
        maxAge: '365d',
      })
    );
    app.use(
      '/src/assets/images',
      express.static(path.join(distDir, 'src', 'assets', 'images'), {
        index: false,
        maxAge: '1d',
      })
    );
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));
    let lastGoodHtml = '';
    try {
      lastGoodHtml = await fs.readFile(distIndexPath, 'utf-8');
    } catch {
      lastGoodHtml = '';
    }
    let rebuildPromise: Promise<void> | null = null;
    const ensureDistExists = () => {
      if (rebuildPromise) return rebuildPromise;
      rebuildPromise = (async () => {
        try {
          const { build } = await import('vite');
          await build();
          lastGoodHtml = await fs.readFile(distIndexPath, 'utf-8');
        } catch {
          // Keep existing cached HTML or retry on next request
        } finally {
          rebuildPromise = null;
        }
      })();
      return rebuildPromise;
    };

    app.get('*', async (req: Request, res: Response) => {
      const reqPath = req.path || '/';
      if (
        reqPath.startsWith('/assets/') ||
        reqPath.startsWith('/src/') ||
        reqPath.startsWith('/api/')
      ) {
        res.status(404).end('Not Found');
        return;
      }
      try {
        const htmlPath = path.resolve(distDir, 'index.html');
        let template = '';
        try {
          template = await fs.readFile(htmlPath, 'utf-8');
          lastGoodHtml = template;
        } catch {
          if (lastGoodHtml) {
            template = lastGoodHtml;
          } else {
            await ensureDistExists();
            template = lastGoodHtml;
          }
        }
        if (!template) {
          res
            .status(503)
            .setHeader('Content-Type', 'text/html; charset=utf-8')
            .setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
            .end('<!doctype html><html lang="id"><head><meta charset="utf-8"><meta http-equiv="refresh" content="2"><title>Memuat Aplikasi...</title></head><body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;color:#0F1B3D">Memuat versi terbaru aplikasi...</body></html>');
          return;
        }
        try {
          const guestParam = typeof req.query?.to === 'string' ? req.query.to : '';
          const seo = await resolveDynamicSeoMetadata(req.path, guestParam);

          if (seo.isPrivate) {
            res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nocache');
          }
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          const finalHtml = injectSeoMetadataIntoHtml(template, seo);
          res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').end(finalHtml);
        } catch {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').end(template);
        }
      } catch (err) {
        console.error('Failed to serve dist/index.html:', err);
        res.status(500).setHeader('Content-Type', 'text/plain; charset=utf-8').end('Internal Server Error');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`YouthCreative server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
