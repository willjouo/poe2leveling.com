import { rm, mkdir, cp } from 'fs/promises';
import { build } from 'esbuild';
import { join } from 'path';

(async () => {
  // Production flag
  const isProd = process.argv.includes('--production');
  process.env.NODE_ENV = isProd ? 'production' : 'development';
  console.log('Building in production:', isProd);

  // Folder
  console.log('Creating/cleaning dist folder...');
  await rm(join(__dirname, '../dist'), { recursive: true, force: true });
  await mkdir(join(__dirname, '../dist/data'), { recursive: true });

  // Server
  console.log(`  - server.ts`);
  await build({
    absWorkingDir: __dirname,
    entryPoints: ['../src/server/main.ts'],
    outfile: '../dist/server.min.js',
    platform: 'node',
    bundle: true,
    minify: isProd,
    sourcemap: !isProd,
    // pino spawns worker threads whose paths are resolved from __dirname at
    // runtime; bundling them breaks that lookup, so keep them external.
    external: ['pino', 'pino-pretty', 'thread-stream'],
    banner: {
      js: '// Copyright',
    },
  });

  // CSS & JS
  console.log('Building frontend...');
  const FRONTEND = [
    { input: '../src/server/assets/css/main.css', output: '../dist/public/assets/main.min.css' },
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
      external: ['*.woff2', '*.jpg'],
      sourcemap: !isProd,
      banner: {
        js: '// Copyright',
        css: '/* Copyright */',
      },
    });
  }

  // Copy public assets
  console.log('Copying assets...');
  await cp(join(__dirname, '../src/server/assets/public'), join(__dirname, '../dist/public'), {
    recursive: true,
  });
  await cp(join(__dirname, '../src/server/content'), join(__dirname, '../dist/data/content'), {
    recursive: true,
  });
  await cp(join(__dirname, '../src/server/views'), join(__dirname, '../dist/data/views'), {
    recursive: true,
  });

  // dev .env
  if (!isProd) {
    try {
      await cp(join(__dirname, '../.env'), join(__dirname, '../dist/.env'));
    } catch (e) {
      console.error('Could not copy .env file for dev build.');
    }
  }
})();
