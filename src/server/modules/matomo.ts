import EventEmitter from 'node:events';
import { config } from './config';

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

/** null when MATOMO_URL is not configured: tracking is disabled. */
export const matomoTracker = config.matomo.url
  ? new MatomoTracker(config.matomo.siteId, config.matomo.url)
  : null;
