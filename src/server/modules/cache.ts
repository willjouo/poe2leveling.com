import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { RequestHandler, Response } from 'express';
import { fromRoot } from './root';

const DAY = 24 * 60 * 60;

let cssVersion = '';

export async function loadAssetVersions(): Promise<void> {
  const css = await readFile(fromRoot('public/assets/main.min.css'));
  cssVersion = createHash('sha256').update(css).digest('hex').slice(0, 10);
}

export function getCssVersion(): string {
  return cssVersion;
}

export function setStaticCacheHeaders(res: Response, filePath: string): void {
  const ext = extname(filePath).toLowerCase();
  if (ext === '.css') {
    res.setHeader('Cache-Control', `public, max-age=${365 * DAY}, immutable`);
  } else if (['.ttf', '.woff', '.woff2'].includes(ext)) {
    res.setHeader('Cache-Control', `public, max-age=${30 * DAY}`);
  } else if (['.png', '.jpg', '.svg', '.ico', '.webmanifest'].includes(ext)) {
    res.setHeader('Cache-Control', `public, max-age=${7 * DAY}`);
  } else {
    res.setHeader('Cache-Control', 'no-cache');
  }
}

export const dynamicCacheHeaders: RequestHandler = (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache');
  next();
};
