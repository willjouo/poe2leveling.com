import EventEmitter from 'node:events';
import { RequestHandler, Response } from 'express';
import { config } from './config';
import { error, info } from './log';

export class MatomoTracker extends EventEmitter {
  private siteId: number;
  private trackerUrl: string;

  constructor(siteId: number, trackerUrl: string) {
    super();
    this.siteId = siteId;
    this.trackerUrl = trackerUrl;
  }

  track(options: Record<string, string | number>): void {
    if (!('url' in options)) {
      throw new Error('No URL specified.');
    }

    const params = new URLSearchParams();
    params.set('idsite', String(this.siteId));
    params.set('rec', '1');
    for (const [k, v] of Object.entries(options)) {
      params.set(k, String(v));
    }

    fetch(`${this.trackerUrl}?${params}`)
      .then((res) => {
        if (!res.ok) this.emit('error', new Error(`Matomo returned HTTP ${res.status}`));
      })
      .catch((err) => this.emit('error', err));
  }
}

interface PageView {
  title: string;
}

/** Marks the response as a page view, tracked if the final status is a success. */
export function markPageView(res: Response, title: string): void {
  res.locals.pageView = { title } satisfies PageView;
}

/**
 * Tracks once the response is sent, and only real page views: GET requests answered with
 * a response marked by markPageView() (HTML pages) and a success status. 404s from scanners
 * (wp-admin, .env...), Markdown/llms.txt, static files and errors are ignored.
 *
 * Returns a no-op middleware when MATOMO_URL is not configured.
 */
export async function createMatomoMiddleware(): Promise<RequestHandler> {
  if (!config.matomo.url) {
    await info('[matomo] MATOMO_URL not set, tracking disabled');
    return (_req, _res, next) => next();
  }

  const tracker = new MatomoTracker(config.matomo.siteId, config.matomo.url);
  tracker.on('error', (err: Error) => error(`[matomo] ${err.message}`));

  return (req, res, next) => {
    if ((req.headers['user-agent'] ?? '').toLowerCase().includes('uptime-kuma')) {
      return next();
    }
    res.on('finish', () => {
      const pageView = res.locals.pageView as PageView | undefined;
      if (req.method !== 'GET' || !pageView || res.statusCode >= 400) {
        return;
      }
      try {
        const params: Record<string, string> = {
          url: `${config.siteUrl}${req.originalUrl}`,
          ua: req.headers['user-agent'] ?? '',
          lang: req.headers['accept-language'] ?? '',
          urlref: req.headers['referer'] ?? '',
          cip: req.ip ?? '',
        };
        if (pageView.title) {
          params.action_name = pageView.title;
        }
        if (config.matomo.token) {
          params.token_auth = config.matomo.token;
        }
        tracker.track(params);
      } catch (e: unknown) {
        error(`[matomo] ${e}`);
      }
    });
    next();
  };
}
