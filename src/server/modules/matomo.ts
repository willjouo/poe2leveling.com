import EventEmitter from 'node:events';

export class MatomoTracker extends EventEmitter {
  private siteId: number;
  private trackerUrl: string;

  /**
   * @param trackerUrl https://example.com/matomo.php
   */
  constructor(siteId: number, trackerUrl: string) {
    super();
    this.siteId = siteId;
    this.trackerUrl = trackerUrl;
  }

  /**
   * Fire-and-forget tracking call to the Matomo HTTP API.
   * Errors are emitted as 'error' events rather than thrown.
   *
   * For a full list of parameters see:
   * https://developer.matomo.org/api-reference/tracking-api
   */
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

export const matomoTracker = new MatomoTracker(2, 'https://analytics.wllm.fr/matomo.php');
