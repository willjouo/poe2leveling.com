import { readFile } from 'node:fs/promises';
import { fromRoot } from './root';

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

export interface GuideRender {
  id: string;
  name: string;
  html: string;
}

interface GuideParams {
  id: string;
  name: string;
  nextId: string | null;
}

const GUIDES: GuideParams[] = [
  {
    id: 'act-1',
    name: 'Act 1',
    nextId: 'act-2',
  },
  {
    id: 'act-2',
    name: 'Act 2',
    nextId: 'act-3',
  },
  {
    id: 'act-3',
    name: 'Act 3',
    nextId: 'act-4',
  },
  {
    id: 'act-4',
    name: 'Act 4',
    nextId: 'interlude-1',
  },
  {
    id: 'interlude-1',
    name: 'Interlude 1',
    nextId: 'interlude-2',
  },
  {
    id: 'interlude-2',
    name: 'Interlude 2',
    nextId: 'interlude-3',
  },
  {
    id: 'interlude-3',
    name: 'Interlude 3',
    nextId: null,
  },
];

class GuideService {
  private cache: Record<string, GuideRender> = {};

  async initialize() {
    for (const guide of GUIDES) {
      const fileContent = await readFile(fromRoot(`data/content/${guide.id}.md`), 'utf8');
      const parsed: Guide = this.analyseGuideFile(guide.id, guide.name, fileContent);
      this.cache[guide.id] = {
        id: guide.id,
        name: guide.name,
        html: this.renderSingleGuide(parsed, guide.nextId),
      };
    }
  }

  getGuide(id: string): GuideRender {
    if (!(id in this.cache)) {
      throw new Error('Guide not found.');
    }
    return this.cache[id];
  }

  private analyseGuideFile(actId: string, actName: string, content: string): Guide {
    const lines = content.replace(/\r\n/g, '\n').split('\n');
    const steps = [];

    let currentStep: GuideZone | null = null;
    for (let i = 0; i < lines.length; ++i) {
      const line = lines[i].trim();
      if (line.length === 0) {
        continue;
      }

      // Comment
      if (line.startsWith('//')) {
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
          steps: [],
        };
        continue;
      }

      // Lines
      if (currentStep === null) {
        throw new Error(`Zone steps before header at line ${i + 1}`);
      }
      const typeIndex = line.indexOf(':');

      // Single line without text
      if (typeIndex === -1) {
        if (line === 'npc') {
          currentStep.steps.push({
            type: 'npc',
            text: 'Talk to NPCs',
          });
        } else if (line === 'tp') {
          currentStep.steps.push({
            type: 'tp',
            text: 'Teleport back to town',
          });
        } else {
          throw new Error(`Unknown type at line ${i + 1}: ${line}`);
        }
        continue;
      }

      // Content
      const validType = [
        'tp',
        'kill',
        'use',
        'find',
        'exit',
        'travel',
        'loot',
        'npc',
        'wp',
        'info',
      ];
      const validFlags = ['opt', 'league', 'firstchar'];
      const allFlags = [...validType, ...validFlags];
      const flags = line.substring(0, typeIndex).trim().split(',');
      const content = line.substring(typeIndex + 1).trim();
      if (!flags.every((f) => allFlags.includes(f))) {
        throw new Error(`Unknown flags at line ${i + 1}: ${flags}`);
      }
      if (!flags.some((f) => validType.includes(f))) {
        throw new Error(`No valid type at line ${i + 1}: ${flags}`);
      }
      const step: GuideStep = {
        type: validType.find((t) => flags.includes(t)) as any,
        text: content,
      };
      if (flags.includes('opt')) {
        step.optional = true;
      }
      if (flags.includes('league')) {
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

  private renderSingleGuide(content: Guide, nextId: string | null): string {
    return `
    ${content.zones.map((z) => this.renderZone(z)).join('')}
    ${
      nextId
        ? `<div class="act-cards act-cards-full">
      <a class="act-card" href="/${nextId}">Next section</a>
    </div>`
        : ''
    }
    `;
  }

  private renderZone(zone: GuideZone): string {
    return `<div class="guide-zone guide-zone-${zone.type}">
      <h3>${zone.name}</h3>
      <ul>${zone.steps.map((s) => this.renderSingleStep(s)).join('')}</ul>
    </div>`;
  }

  private renderSingleStep(step: GuideStep): string {
    const extra = [];
    if (step.optional) {
      extra.push('(Optional)');
    } else if (step.league) {
      extra.push('(Current league)');
    } else if (step.firstChar) {
      extra.push('(First character)');
    }
    return `<li class="guide-step-${step.type}"><img class="guide-step-icon" src="assets/type-${step.type}.svg" alt="Step type: ${step.type}">${extra.length > 0 ? `${extra.join('')} ` : ''}${this.renderText(step.text)}</li>`;
  }

  private renderText(text: string): string {
    return text.replace(/\[(.*?):(.*?)\]/g, (match: string, type: string, text: string) => {
      return `<span class="guide-text-${type}">${text}</span>`;
    });
  }
}

export const guideService = new GuideService();
