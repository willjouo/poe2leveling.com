import { readFile, rm, mkdir, cp } from "fs/promises";
import { build } from 'esbuild';
import { renderFullPage } from "./pageRender";
import { join } from "path";
import { getGuideContent } from "./guideRender";

(async () => {
  // Production flag
  const isProd = process.argv.includes('--production');
  process.env.NODE_ENV = isProd ? 'production' : 'development';
  console.log('Building in production:', isProd);

  // Folder
  console.log('Creating/cleaning dist folder...');
  await rm(join(__dirname, '../dist'), { recursive: true, force: true });
  await mkdir(join(__dirname, '../dist'), { recursive: true });

  // Render legal
  await renderFullPage({
    outputFile: join(__dirname, '../dist/index.html'),
    minify: isProd,
    vars: {
      siteName: 'PoE 2 Leveling',
      author: 'PoE 2 Leveling',
      pageTitle: 'PoE 2 Leveling Guide - Fast Acts 1-4 & Campaign Walkthrough',
      pageDescription: 'Path of Exile 2 Leveling Guide - full Acts 1-4 walkthrough. Fast, simple, zone-by-zone steps to level efficiently and never miss key quests or items.',
      socialTitle: 'PoE 2 Leveling Guide - Fast Acts 1-4 Campaign Walkthrough',
      socialDescription: 'Fast and minimal Path of Exile 2 Acts 1-4 leveling guide. Clear objectives, no fluff.',
      url: 'https://poe2leveling.com/',
      ldjson: `<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": "Path of Exile 2 Leveling Guide (Acts 1-4)",
    "description": "Fast, minimal Path of Exile 2 leveling guide covering all Acts 1-4 and interludes. Step-by-step walkthrough designed for efficient campaign progression.",
    "totalTime": "PT15H"
  }
  </script>`,
      content: await getGuideContent()
    }
  });
  await renderFullPage({
    outputFile: join(__dirname, '../dist/legal.html'),
    minify: isProd,
    vars: {
      siteName: 'PoE 2 Leveling',
      author: 'PoE 2 Leveling',
      pageTitle: 'Terms of Use | Path of Exile 2 Leveling Guide',
      pageDescription: 'Read the terms of use for poe2leveling.com — the minimal, fast Path of Exile 2 campaign guide. Learn about usage rights and limitations.',
      socialTitle: 'Terms of Use - Path of Exile 2 Leveling Guide',
      socialDescription: 'Review the terms of use for poe2leveling.com. Learn about permitted use and content ownership for this Path of Exile 2 leveling guide.',
      url: 'https://poe2leveling.com/legal.html',
      ldjson: '',
      content: await readFile(join(__dirname, 'assets/legal.html'), 'utf8')
    }
  });
  await renderFullPage({
    outputFile: join(__dirname, '../dist/privacy.html'),
    minify: isProd,
    vars: {
      siteName: 'PoE 2 Leveling',
      author: 'PoE 2 Leveling',
      pageTitle: 'Privacy Policy | Path of Exile 2 Leveling Guide',
      pageDescription: 'Read how poe2leveling.com handles analytics and user privacy.',
      socialTitle: 'Privacy Policy - Path of Exile 2 Leveling Guide',
      socialDescription: 'Read how poe2leveling.com handles analytics and user privacy.',
      url: 'https://poe2leveling.com/privacy.html',
      ldjson: '',
      content: await readFile(join(__dirname, 'assets/privacy.html'), 'utf8')
    }
  });

  // CSS & JS
  console.log('Building frontend...');
  const FRONTEND = [
    { input: './public/js/client.ts', output: '../dist/assets/main.min.js' },
    { input: './public/css/main.css', output: '../dist/assets/main.min.css' }
  ];
  for (let i = 0; i < FRONTEND.length; ++i) {
    console.log(`  - ${FRONTEND[i].output}`);
    await build({
      absWorkingDir: __dirname,
      entryPoints: [FRONTEND[i].input],
      outfile: FRONTEND[i].output,
      platform: 'browser',
      bundle: true,
      minify: isProd,
      external: ['*.ttf', '*.jpg'],
      sourcemap: !isProd,
      banner: {
        js: '// Copyright',
        css: '/* Copyright */'
      }
    });
  }

  // Copy public assets
  console.log('Copying assets...');
  await cp(join(__dirname, './public/root'), join(__dirname, '../dist'), { recursive: true });
})();