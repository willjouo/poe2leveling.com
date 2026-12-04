import { readFile } from 'node:fs/promises';
import { parse } from 'yaml';
import { fromRoot } from './root';

export interface SiteInfo {
  /** "0.5.1", etc */
  gameVersion: string;
  /** "Return of the Ancients" */
  gameVersionName: string;
  /** YYYY-MM-DD */
  lastUpdate: string;
  /** Public source code repository */
  repoUrl: string;
}

let site: SiteInfo | null = null;

export async function loadSiteInfo(): Promise<void> {
  const raw: Partial<Record<keyof SiteInfo, unknown>> = parse(
    await readFile(fromRoot('data/content/site.yml'), 'utf8'),
  );
  const read = (key: keyof SiteInfo): string => {
    const value = raw?.[key];
    if (typeof value !== 'string' || value === '') {
      throw new Error(`[site] site.yml: "${key}" is missing or not a string.`);
    }
    return value;
  };
  site = {
    gameVersion: read('gameVersion'),
    gameVersionName: read('gameVersionName'),
    lastUpdate: read('lastUpdate'),
    repoUrl: read('repoUrl'),
  };
}

export function siteInfo(): SiteInfo {
  if (!site) {
    throw new Error('[site] Site info not loaded. Call loadSiteInfo() first.');
  }
  return site;
}
