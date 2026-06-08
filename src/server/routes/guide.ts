import { Router } from "express";
import { send404, sendPage } from "../modules/renderer";
import { guideService } from "../modules/guides";

const guideRouter = Router();

guideRouter.get('/', (req, res) => {
  sendPage(req, res, {
    template: 'guide',
    title: `Path of Exile 2 Leveling Guide`,
    description: `Path of Exile 2 Leveling Guide - Act 1-4 and interludes walkthrough - Fast, simple, zone-by-zone steps to level efficiently and never miss key quests or items.`,
    canonical: `https://poe2leveling.com/`,
    ldjson: `<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": "Path of Exile 2 Leveling Guide",
    "description": "Fast, minimal Path of Exile 2 leveling guide covering all acts (Act 1-4) and interludes. Step-by-step walkthrough designed for efficient campaign progression.",
    "totalTime": "PT2H"
  }
  </script>`,
    type: 'guest'
  });
});

guideRouter.get('/:id', (req, res) => {
  try {
    const guide = guideService.getGuide(req.params.id);
    sendPage(req, res, {
      template: 'guide',
      title: `${guide.name} | Path of Exile 2 Leveling Guide`,
      description: `${guide.name} walkthrough - Path of Exile 2 Leveling Guide - Fast, simple, zone-by-zone steps to level efficiently and never miss key quests or items.`,
      canonical: `https://poe2leveling.com/${req.params.id}`,
      ldjson: `<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": "Path of Exile 2 Leveling Guide (${guide.name})",
    "description": "Fast, minimal Path of Exile 2 leveling guide covering ${guide.name}. Step-by-step walkthrough designed for efficient campaign progression.",
    "totalTime": "PT2H"
  }
  </script>`,
      type: 'guest',
      templateVars: {
        actname: guide.name,
        actcontent: guide.html
      }
    });
  }
  catch {
    send404(req, res);
  }
});

export default guideRouter;