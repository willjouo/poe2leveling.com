import { Router } from 'express';
import { send404, sendPage } from '../modules/renderer';
import { guideService } from '../modules/guides';

const guideRouter = Router();

guideRouter.get('/', (req, res) => {
  sendPage(req, res, {
    template: 'home',
    title: `Path of Exile 2 Campaign Guide`,
    description: `Path of Exile 2 Campaign Guide - Act 1-4 and interludes walkthrough - Fast, simple, zone-by-zone steps to level efficiently and never miss key quests or items.`,
    canonical: `https://poe2leveling.com/`,
    ldjson: `<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": "Path of Exile 2 Campaign Guide",
    "description": "Fast, minimal Path of Exile 2 campaign guide covering all acts (Act 1-4) and interludes. Step-by-step walkthrough designed for efficient campaign progression.",
    "totalTime": "PT2H"
  }
  </script>`,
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
    .set('Link', `<https://poe2leveling.com/>; rel="canonical"`)
    .send(guideService.getLlmsFullTxt());
});

guideRouter.get('/:id.md', (req, res) => {
  try {
    const guide = guideService.getGuide(req.params.id);
    res
      .type('text/markdown; charset=utf-8')
      .set('Link', `<https://poe2leveling.com/${req.params.id}>; rel="canonical"`)
      .send(guide.md);
  } catch {
    res.status(404).type('text/plain').send(`Could not find guide.`);
  }
});

guideRouter.get('/:id', (req, res) => {
  try {
    const guide = guideService.getGuide(req.params.id);
    sendPage(req, res, {
      template: 'guide',
      title: `${guide.name} | Path of Exile 2 Campaign Guide`,
      description: `${guide.name} walkthrough - Path of Exile 2 Campaign Guide - Fast, simple, zone-by-zone steps to level efficiently and never miss key quests or items.`,
      canonical: `https://poe2leveling.com/${req.params.id}`,
      ldjson: `<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": "Path of Exile 2 Campaign Guide (${guide.name})",
    "description": "Fast, minimal Path of Exile 2 campaign guide covering ${guide.name}. Step-by-step walkthrough designed for efficient campaign progression.",
    "totalTime": "PT2H"
  }
  </script>`,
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
