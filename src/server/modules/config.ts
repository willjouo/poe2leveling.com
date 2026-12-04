import dotenv from 'dotenv';

dotenv.config({ quiet: true });

function readInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  const value = Number.parseInt(raw);
  if (Number.isNaN(value)) {
    throw new Error(`[config] ${name} must be an integer, got "${raw}".`);
  }
  return value;
}

export const config = {
  /* no trailing slash */
  siteUrl: (process.env.SITE_URL || 'https://poe2leveling.com').replace(/\/+$/, ''),
  port: readInt('PORT', 3000),
  matomo: {
    /** https://example.com/matomo.php */
    url: process.env.MATOMO_URL ?? '',
    siteId: readInt('MATOMO_SITE_ID', 0),
    token: process.env.MATOMO_TOKEN ?? '',
  },
};
