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

async function startServer(): Promise<void> {
  if (!IS_PRODUCTION) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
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
        const finalHtml = injectSeoMetadataIntoHtml(transformed, seo);
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').end(finalHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', async (req: Request, res: Response) => {
      try {
        const htmlPath = path.resolve(distDir, 'index.html');
        const template = await fs.readFile(htmlPath, 'utf-8');
        const guestParam = typeof req.query?.to === 'string' ? req.query.to : '';
        const seo = await resolveDynamicSeoMetadata(req.path, guestParam);

        if (seo.isPrivate) {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nocache');
        }
        const finalHtml = injectSeoMetadataIntoHtml(template, seo);
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').end(finalHtml);
      } catch {
        res.sendFile(path.resolve(distDir, 'index.html'));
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
