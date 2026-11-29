import { Router } from 'express';
import { send404, sendPage } from '../modules/renderer';

const legalRouter = Router();

legalRouter.get('/legal', (req, res) => {
  sendPage(req, res, {
    template: 'legal',
    title: `Terms of Use | Path of Exile 2 Leveling Guide`,
    description: `Read the terms of use for poe2leveling.com - the minimal, fast Path of Exile 2 campaign guide. Learn about usage rights and limitations.`,
    canonical: `https://poe2leveling.com/legal`,
    type: 'guest',
  });
});

legalRouter.get('/privacy', (req, res) => {
  try {
    sendPage(req, res, {
      template: 'privacy',
      title: `Privacy Policy | PoE 2 Leveling`,
      description: `Read how poe2leveling.com handles analytics and user privacy.`,
      canonical: `https://poe2leveling.com/privacy`,
      type: 'guest',
    });
  } catch {
    send404(req, res);
  }
});

export default legalRouter;
