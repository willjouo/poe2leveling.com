import { execSync } from "child_process";
import { join } from "path";
import express from 'express';
import { readFile, watch } from "fs/promises";

function build() {
  execSync('npm run build', {
    encoding: 'utf8',
    cwd: join(__dirname, '..'),
    stdio: 'inherit'
  });
  return true;
}

function debounceBuild() {
  if (global.build) {
    clearTimeout(global.build);
  }
  global.build = setTimeout(build, 1000);
}

(async () => {
  build();

  const root = join(__dirname, '..');

  const systemServer = express();
  systemServer.use(express.static(join(root, 'dist')));
  systemServer.use(async (req, res) => {
    res.send(await readFile(join(root, 'dist/index.html'), 'utf8'));
  });
  systemServer.listen(80, () => {
    console.log(`Dev server on ${80}`);
  });

  try {
    const watcher = watch(join(__dirname, '../src'), { recursive: true });
    for await (const event of watcher) {
      debounceBuild();
    }
  } catch (err) {
    throw err;
  }
})();