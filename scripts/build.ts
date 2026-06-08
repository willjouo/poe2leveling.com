import { rm, mkdir, cp } from "fs/promises";
import { build } from 'esbuild';
import { join } from "path";

(async () => {
  // Production flag
  const isProd = process.argv.includes('--production');
  process.env.NODE_ENV = isProd ? 'production' : 'development';
  console.log('Building in production:', isProd);

  // Folder
  console.log('Creating/cleaning dist folder...');
  await rm(join(__dirname, '../dist'), { recursive: true, force: true });
  await mkdir(join(__dirname, '../dist'), { recursive: true });

  // CSS & JS
  console.log('Building frontend...');
  const FRONTEND = [
    { input: '../src/server/public/js/client.ts', output: '../dist/assets/main.min.js' },
    { input: '../src/server/public/css/main.css', output: '../dist/assets/main.min.css' }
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
  await cp(join(__dirname, '../src/server/assets'), join(__dirname, '../dist'), { recursive: true });
})();