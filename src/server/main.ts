import { NextFunction, Request, Response } from "express";
import express from 'express';
import { createServer } from "node:http";
import { error, info, initialize, logErrorSync } from "./modules/log";
import { fromRoot } from "./modules/root";
import { send404 } from "./modules/renderer";
import { matomoTracker } from "./modules/matomo";
import guideRouter from "./routes/guide";
import { guideService } from "./modules/guides";
import legalRouter from "./routes/legal";

export class WebServer {
  private isExiting: boolean = false;

  private server: express.Express | null = null;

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
    await guideService.initialize();

    // Start HTTP server
    this.server = express();
    this.server.disable('x-powered-by');
    this.server.set('trust proxy', 1);

    // Static files (before no-cache header)
    this.server.get('/robots.txt', (req, res) => {
      res.setHeader('Content-Type', 'text/plain');
      res.send('User-agent: *\nDisallow: /');
    });
    this.server.use('/', express.static(fromRoot('public')));

    // no-cache
    this.server.use((req, res, next) => {
      res.header('Cache-Control', 'private, no-cache, no-store, must-revalidate');
      res.header('Expires', '-1');
      res.header('Pragma', 'no-cache');
      next();
    });

    // Analytics
    matomoTracker.on('error', (err: Error) => error(`[matomo] ${err.message}`));
    this.server.use((req, _res, next) => {
      if ((req.headers['user-agent'] ?? '').toLowerCase().includes('uptime-kuma')) {
        return next();
      }
      try {
        const clientIp = req.ip ?? '';
        const token = process.env.MATOMO_TOKEN ?? '';
        const params: Record<string, string> = {
          url: `https://poe2leveling.com${req.originalUrl}`,
          ua: req.headers['user-agent'] ?? '',
          lang: req.headers['accept-language'] ?? '',
          urlref: req.headers['referer'] ?? '',
          cip: clientIp,
        };
        if (token) {
          params.token_auth = token;
        }
        matomoTracker.track(params);
      }
      catch (e: unknown) {
        error(`${e}`);
      }
      next();
    });

    // Non-session routes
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
    const port = process.env.PORT ?? 3000;
    createServer(this.server).listen(port, async () => {
      await info(`Main server listening on port ${port}`);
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

    await info('[main] Exiting...');
    process.exit(code);
  }
}

(new WebServer()).start();