// load config first
import { config } from './modules/config';

import { NextFunction, Request, Response } from 'express';
import express from 'express';
import { createServer, Server } from 'node:http';
import { error, info, initialize, logErrorSync } from './modules/log';
import { fromRoot } from './modules/root';
import { send404 } from './modules/renderer';
import { createMatomoMiddleware } from './modules/matomo';
import { securityHeaders } from './modules/security';
import { dynamicCacheHeaders, loadAssetVersions, setStaticCacheHeaders } from './modules/cache';
import guideRouter from './routes/guide';
import { guideService } from './modules/guides';
import legalRouter from './routes/legal';
import seoRouter from './routes/seo';
import { loadSiteInfo } from './modules/site';

export class WebServer {
  private isExiting: boolean = false;

  private server: express.Express | null = null;

  private httpServer: Server | null = null;

  constructor() {
    this.gracefulShutdown = this.gracefulShutdown.bind(this);
  }

  async start() {
    this.server = null;

    await initialize(fromRoot('data/logs'));

    // Exception and signals handling
    process.on('SIGTERM', this.gracefulShutdown);
    process.on('SIGHUP', this.gracefulShutdown);
    process.on('SIGINT', this.gracefulShutdown);
    process.on('uncaughtException', async (err) => {
      logErrorSync(err);
      await this.gracefulShutdown('uncaughtException', 1);
    });
    process.on('unhandledRejection', (err) => {
      logErrorSync(err);
    });

    await info(`PoE2Leveling (node ${process.version})`);
    await info(`Root folder: ${fromRoot()}`);
    await info(`[config] Loading configuration...`);

    // Load/pre-render guides
    await loadSiteInfo();
    await guideService.initialize();
    await loadAssetVersions();

    // Start HTTP server
    this.server = express();
    this.server.disable('x-powered-by');
    this.server.set('trust proxy', 1);

    // Security headers (before static files, so they get them too)
    this.server.use(securityHeaders);

    // Static files, with their own cache durations
    this.server.use('/', express.static(fromRoot('public'), { setHeaders: setStaticCacheHeaders }));

    // Everything else is dynamic: always revalidated
    this.server.use(dynamicCacheHeaders);

    // Analytics
    this.server.use(await createMatomoMiddleware());

    // Non-session routes
    this.server.use(seoRouter);
    this.server.use(legalRouter);
    this.server.use(guideRouter);

    // 404
    this.server.use((req, res, _next) => {
      send404(req, res);
    });

    // Error handler
    this.server.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
      error(`[main] An error occured for a page: ${err.stack}`).catch((logErr) => {
        console.error('[main] Logger failed:', logErr, '\nOriginal error:', err.stack);
      });
      res.status(500).send('An error occured.');
    });

    // Start main HTTP server
    this.httpServer = createServer(this.server);
    this.httpServer.listen(config.port, async () => {
      await info(`Main server listening on port ${config.port}`);
    });
  }

  /**
   * Attempt to close the server as gracefully as possible.
   */
  async gracefulShutdown(source: string | null = null, code: number = 0) {
    // Don't shutdown twice
    if (this.isExiting) {
      return;
    }

    await info(`[main] Shutting down${source ? ` (from ${source})` : ''}...`);
    this.isExiting = true;

    // Stop accepting connections and let in-flight requests finish (10s max)
    if (this.httpServer) {
      const httpServer = this.httpServer;
      httpServer.closeIdleConnections();
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 10_000);
        httpServer.close(() => {
          clearTimeout(timer);
          resolve();
        });
      });
    }

    await info('[main] Exiting...');
    process.exit(code);
  }
}

new WebServer().start();
