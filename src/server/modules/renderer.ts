import { Request, Response } from 'express';
import { renderTemplate } from './template';
import { config } from './config';
import { siteInfo } from './site';
import { markPageView } from './matomo';
import { escapeHTML } from './escape';
import { getCssVersion } from './cache';

export interface PageExtra {
  type: 'js' | 'css' | 'custom';
  content: string;
}

export interface PageParams {
  type: 'none' | 'guest';
  title?: string;
  description?: string;
  canonical?: string;
  robots?: string;
  ldjson?: string;
  template: string;
  templateVars?: { [key: string]: string };
  extraHeader?: PageExtra[];
  extraFooter?: PageExtra[];
}

function renderExtra(extra: PageExtra): string {
  if (extra.type == 'js') {
    return `<script src="${extra.content}"></script>`;
  } else if (extra.type == 'css') {
    return `<link rel="stylesheet" href="${extra.content}">`;
  } else if (extra.type == 'custom') {
    return extra.content;
  }
  throw new Error(`Could not render extra type: ${extra.type}`);
}

function renderExtras(extras: PageExtra[]): string {
  return extras.map((e) => renderExtra(e)).join('');
}

/** Variables available in every template: {{siteUrl}}, {{gameVersion}}, {{gameVersionName}}, {{lastUpdate}}, {{repoUrl}}, {{cssVersion}}. */
function globalVars(): Record<string, string> {
  return { siteUrl: config.siteUrl, cssVersion: getCssVersion(), ...siteInfo() };
}

function markCurrentNavLink(header: string, path: string): string {
  const link = `<a href="${path}">`;
  return header.replace(link, `<a href="${path}" aria-current="page">`);
}

export async function renderPage(req: Request, params: PageParams): Promise<string> {
  if (params.type === 'none') {
    return await renderTemplate(params.template, {
      ...globalVars(),
      ...(params.templateVars ? params.templateVars : {}),
    });
  } else if (params.type === 'guest') {
    const headerTemplate = await renderTemplate('parts/header', {
      ...globalVars(),
      pageTitle: escapeHTML(params.title ? params.title : `PoE 2 Leveling`),
      pageDescription: escapeHTML(params.description ?? ''),
      robots: params.robots ?? 'index, follow',
      url: params.canonical ?? '',
      ldjson: params.ldjson ?? '',
      extras: params.extraHeader ? renderExtras(params.extraHeader) : '',
      ...(params.templateVars ? params.templateVars : {}),
    });
    const header = markCurrentNavLink(headerTemplate, req.path);

    const content = await renderTemplate(params.template, {
      ...globalVars(),
      ...(params.templateVars ? params.templateVars : {}),
    });

    const footer = await renderTemplate('parts/footer', {
      ...globalVars(),
      extras: params.extraFooter ? renderExtras(params.extraFooter) : '',
    });

    return `${header}${content}${footer}`;
  }
  throw new Error(`Unknown page type: ${params.type}`);
}

export async function sendPage(req: Request, res: Response, params: PageParams): Promise<void> {
  markPageView(res, params.title ?? '');
  res.send(await renderPage(req, params));
}

export async function send404(req: Request, res: Response) {
  res.status(404);
  sendPage(req, res, {
    type: 'guest',
    template: '404',
    title: 'Page not found | PoE 2 Leveling',
    description:
      'This page does not exist. Browse the Path of Exile 2 campaign guide from the home page.',
    robots: 'noindex, follow',
  });
}
