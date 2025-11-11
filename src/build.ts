import { writeFile, readFile, rm, mkdir, cp, rename } from "fs/promises";
import { build } from 'esbuild';
import * as minify from 'html-minifier-terser';

const { join } = require("path");

interface Guide {
  id: string;
  name: string;
  zones: GuideZone[];
}

interface GuideZone {
  type: 'town' | 'zone';
  name: string;
  steps: GuideStep[];
}

interface GuideStep {
  type: 'tp' | 'kill' | 'use' | 'find' | 'exit' | 'travel' | 'loot' | 'npc' | 'info';
  text: string;
  optional?: boolean;
  league?: boolean;
  firstChar?: boolean;
}

function analyseFile(actId: string, actName: string, content: string): Guide {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const steps = [];

  let currentStep: GuideZone | null = null;
  for (let i = 0; i < lines.length; ++i) {
    const line = lines[i].trim();
    if (line.length === 0) {
      continue;
    }

    // Headers
    if (line.startsWith('# ')) {
      if (currentStep !== null) {
        steps.push(JSON.parse(JSON.stringify(currentStep)));
      }

      let name = line.substring(2);
      const type = name.startsWith('town: ') ? 'town' : 'zone';
      if (type === 'town') {
        name = name.substring(6);
      }
      currentStep = {
        type,
        name,
        steps: []
      };
      continue;
    }

    // Lines
    if (currentStep === null) {
      console.error('Zone steps before header!');
      process.exit(1);
    }
    const typeIndex = line.indexOf(':');

    // Single line without text
    if (typeIndex === -1) {
      if (line === 'npc') {
        currentStep.steps.push({
          type: 'npc',
          text: 'Talk to NPCs'
        });
      }
      else if (line === 'tp') {
        currentStep.steps.push({
          type: 'tp',
          text: 'Teleport back to town'
        });
      }
      else {
        console.error('Unknow type: ' + line);
        process.exit(1);
      }
      continue;
    }

    // Content
    const validType = ['tp', 'kill', 'use', 'find', 'exit', 'travel', 'loot', 'npc', 'wp', 'info'];
    const validFlags = ['opt', 'l0.3', 'firstchar'];
    const allFlags = [...validType, ...validFlags];
    const flags = line.substring(0, typeIndex).trim().split(',');
    const content = line.substring(typeIndex + 1).trim();
    if (!flags.every(f => allFlags.includes(f))) {
      console.error('There is an unknow flags in this: ' + flags);
      process.exit(1);
    }
    if (!flags.some(f => validType.includes(f))) {
      console.error('No valid type in ' + flags);
      process.exit(1);
    }
    const step: GuideStep = {
      type: (validType.find(t => flags.includes(t)) as any),
      text: content
    };
    if (flags.includes('opt')) {
      step.optional = true;
    }
    if (flags.includes('l0.3')) {
      step.league = true;
    }
    if (flags.includes('firstchar')) {
      step.firstChar = true;
    }
    currentStep.steps.push(step);
  }

  if (currentStep !== null) {
    steps.push(currentStep);
  }

  return { id: actId, name: actName, zones: steps };
}

async function renderPage(guides: Guide[]): Promise<string> {
  const output = await readFile(join(__dirname, 'assets/template.html'), 'utf8');
  const buttons = [];
  const content = [];
  for (let i = 0; i < guides.length; ++i) {
    const guide = guides[i];
    buttons.push(`<button data-act="${guide.id}" class="${i === 0 ? 'selected' : ''}">${guide.name}</button>`);
    content.push(renderFile(guide, i === 0));
  }
  return output.replace('{{actbuttons}}', buttons.join('')).replace('{{actcontent}}', content.join(''));
}

function renderFile(content: Guide, visible: boolean): string {
  return `
  <div data-act="${content.id}"${visible ? '' : ' style="display: none"'}>
    <h2 class="guide-chapter-title">${content.name}</h2>
    <div class="guide-chapter">
      ${content.zones.map(z => renderZone(z)).join('')}
    </div>
  </div>`;
}

function renderZone(zone: GuideZone): string {
  return `<div class="guide-zone guide-zone-${zone.type}">
    <div class="guide-zone-name">${zone.name}</div>
    <div class="guide-zone-steps">${zone.steps.map(s => renderSingleStep(s)).join('')}</div>
  </div>`;
}

function renderSingleStep(step: GuideStep): string {
  const extra = [];
  if (step.optional) {
    extra.push('(Optional)');
  }
  else if (step.league) {
    extra.push('(Current league)');
  }
  else if (step.firstChar) {
    extra.push('(First character)');
  }
  return `<div class="guide-step guide-step-${step.type}"><img class="guide-step-icon" src="assets/type-${step.type}.svg" alt="Step type: ${step.type}">${extra.length > 0 ? `${extra.join('')} ` : ''}${renderText(step.text)}</div>`;
}

function renderText(text: string): string {
  return text.replace(/\[(.*?):(.*?)\]/g, (match: string, type: string, text: string) => {
    return `<span class="guide-text-${type}">${text}</span>`;
  })
}

(async () => {
  // Production flag
  const isProd = process.argv.includes('--production');
  process.env.NODE_ENV = isProd ? 'production' : 'development';
  console.log('Building in production:', isProd);

  // Folder
  console.log('Creating/cleaning dist folder...');
  await rm(join(__dirname, '../dist'), { recursive: true, force: true });
  await mkdir(join(__dirname, '../dist'), { recursive: true });

  // Guides
  console.log('Parsing guides...');
  const act1 = analyseFile('act1', 'Act 1', await readFile(join(__dirname, 'assets/content/act1.md'), 'utf8'));
  const act2 = analyseFile('act2', 'Act 2', await readFile(join(__dirname, 'assets/content/act2.md'), 'utf8'));
  const act3 = analyseFile('act3', 'Act 3', await readFile(join(__dirname, 'assets/content/act3.md'), 'utf8'));
  const act4 = analyseFile('act4', 'Act 4', await readFile(join(__dirname, 'assets/content/act4.md'), 'utf8'));
  const i1 = analyseFile('i1', 'Interlude 1', await readFile(join(__dirname, 'assets/content/i1.md'), 'utf8'));
  const i2 = analyseFile('i2', 'Interlude 2', await readFile(join(__dirname, 'assets/content/i2.md'), 'utf8'));
  const i3 = analyseFile('i3', 'Interlude 3', await readFile(join(__dirname, 'assets/content/i3.md'), 'utf8'));
  const html = await renderPage([act1, act2, act3, act4, i1, i2, i3]);
  await writeFile(join(__dirname, '../dist/temp.html'), html, 'utf8');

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
      sourcemap: isProd,
      banner: {
        js: '// Copyright',
        css: '/* Copyright */'
      }
    });
  }

  // Copy public assets
  console.log('Copying assets...');
  await cp(join(__dirname, './public/assets'), join(__dirname, '../dist/assets'), { recursive: true });

  // Minify index.html
  if (isProd) {
    console.log('Minifying html...');
    const minified = await minify.minify(await readFile(join(__dirname, '../dist/temp.html'), 'utf8'), {
      caseSensitive: false,
      collapseWhitespace: true,
      removeComments: true
    });
    await writeFile(join(__dirname, '../dist/index.html'), `${minified}`, 'utf8');
    await rm(join(__dirname, '../dist/temp.html'));
  }
  else {
    await rename(join(__dirname, '../dist/temp.html'), join(__dirname, '../dist/index.html'));

  }
})();