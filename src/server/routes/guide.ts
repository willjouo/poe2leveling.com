import { Request, Response, Router } from 'express';
import { send404, sendPage } from '../modules/renderer';
import { guideService } from '../modules/guides';
import { config } from '../modules/config';
import { siteInfo } from '../modules/site';
import { guideJsonLd, homeJsonLd } from '../modules/structured-data';

const guideRouter = Router();

function wantsMarkdown(req: Request, res: Response): boolean {
  res.vary('Accept');
  return req.accepts(['text/html', 'text/markdown']) === 'text/markdown';
}

guideRouter.get('/', (req, res) => {
  if (wantsMarkdown(req, res)) {
    res.type('text/markdown; charset=utf-8').send(guideService.getLlmsTxt());
    return;
  }
  const homeDescription = `Path of Exile 2 campaign guide for patch ${siteInfo().gameVersion}: fast, zone-by-zone walkthrough of Acts 1-4 and Interludes 1-3. Level efficiently and never miss key quests, permanent buffs or items.`;
  sendPage(req, res, {
    template: 'home',
    title: `Path of Exile 2 Campaign Guide`,
    description: homeDescription,
    canonical: `${config.siteUrl}/`,
    ldjson: homeJsonLd(homeDescription),
    type: 'guest',
    extraHeader: [
      {
        type: 'custom',
        content: `<link rel="alternate" type="text/markdown" href="/llms.txt" title="LLM-friendly overview">`,
      },
    ],
  });
});

guideRouter.get('/llms.txt', (_req, res) => {
  res.type('text/plain; charset=utf-8').send(guideService.getLlmsTxt());
});

guideRouter.get('/llms-full.txt', (_req, res) => {
  res
    .type('text/plain; charset=utf-8')
    .set('Link', `<${config.siteUrl}/>; rel="canonical"`)
    .send(guideService.getLlmsFullTxt());
});

guideRouter.get('/:id.md', (req, res) => {
  try {
    const guide = guideService.getGuide(req.params.id);
    res
      .type('text/markdown; charset=utf-8')
      .set('Link', `<${config.siteUrl}/${req.params.id}>; rel="canonical"`)
      .send(guide.md);
  } catch {
    res.status(404).type('text/plain').send(`Could not find guide.`);
  }
});

guideRouter.get('/:id', (req, res) => {
  try {
    const guide = guideService.getGuide(req.params.id);
    if (wantsMarkdown(req, res)) {
      res.type('text/markdown; charset=utf-8').send(guide.md);
      return;
    }
    const description = `${guide.name} walkthrough for Path of Exile 2 (${siteInfo().gameVersion}): ${guide.summary}. Zone-by-zone steps to level fast and never miss key quests or items.`;
    sendPage(req, res, {
      template: 'guide',
      title: `${guide.name} | Path of Exile 2 Campaign Guide`,
      description,
      canonical: `${config.siteUrl}/${req.params.id}`,
      ldjson: guideJsonLd(guide, description),
      type: 'guest',
      extraHeader: [
        {
          type: 'custom',
          content: `<link rel="alternate" type="text/markdown" href="/${req.params.id}.md">`,
        },
      ],
      templateVars: {
        actname: guide.name,
        actcontent: guide.html,
      },
    });
  } catch {
    send404(req, res);
  }
});

export default guideRouter;
