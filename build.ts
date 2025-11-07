import { writeFile } from "fs/promises";

const { readFile } = require("fs/promises");
const { join } = require("path");

interface Guide {
  zones: GuideZone[];
}

interface GuideZone {
  type: 'town' | 'zone';
  name: string;
  steps: GuideStep[];
}

interface GuideStep {
  type: 'tp' | 'kill' | 'use' | 'find' | 'exit' | 'travel' | 'loot' | 'npc';
  text: string;
  optional?: boolean;
  league?: boolean;
  firstChar?: boolean;
}

function analyseFile(content: string) {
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
    const validType = ['tp', 'kill', 'use', 'find', 'exit', 'travel', 'loot', 'npc'];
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

  return steps;
}

async function renderPage(content: Guide) {
  const template = await readFile(join(__dirname, 'template.html'), 'utf8');
  const output = template.replace('{{content}}', renderFile(content));
  await writeFile(join(__dirname, 'output.html'), output, 'utf8');
}

function renderFile(content: Guide) {
  return `<div class="guide-chapter">
    ${content.zones.map(z => renderZone(z)).join('')}
  </div>`;
}

function renderZone(zone: GuideZone) {
  return `<div class="guide-zone">
    <div class="guide-zone-name">${zone.name}</div>
    <div class="guide-zone-steps">${zone.steps.map(s => renderSingleStep(s)).join('')}</div>
  </div>`;
}

function renderSingleStep(step: GuideStep) {
  return `<div class="guide-step guide-step-${step.type}">${step.text}</div>`;
}

(async () => {
  const act1 = analyseFile(await readFile(join(__dirname, 'act1.md'), 'utf8'));
  renderFile({ zones: act1 });
})();