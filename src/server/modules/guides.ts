import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fromRoot } from "./root";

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

const GUIDES: { [key: string]: string } = {
  'act1': 'Act 1',
  'act2': 'Act 2',
  'act3': 'Act 3',
  'act4': 'Act 4',
  'i1': 'Interlude 1',
  'i2': 'Interlude 2',
  'i3': 'Interlude 3'
}

class GuideService {
  private cache: Record<string, GuideRender> = {};

  async initialize() {
    for (const [id, name] of Object.entries(GUIDES)) {
      const fileContent = await readFile(fromRoot(`data/content/${id}.md`), 'utf8');
      const parsed: Guide = this.analyseGuideFile(id, name, fileContent);
      this.cache[id] = {
        id,
        name,
        html: this.renderSingleGuide(parsed)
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
      const validFlags = ['opt', 'league', 'firstchar'];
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

  private renderSingleGuide(content: Guide): string {
    return `
    <details id="${content.id}">
      <summary><h2 class="guide-chapter-title">${content.name}</h2></summary>
      ${content.zones.map(z => this.renderZone(z)).join('')}
    </details>`;
  }

  private renderZone(zone: GuideZone): string {
    return `<div class="guide-zone guide-zone-${zone.type}">
      <h3>${zone.name}</h3>
      <ul>${zone.steps.map(s => this.renderSingleStep(s)).join('')}</ul>
    </div>`;
  }

  private renderSingleStep(step: GuideStep): string {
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
    return `<li class="guide-step-${step.type}"><img class="guide-step-icon" src="assets/type-${step.type}.svg" alt="Step type: ${step.type}">${extra.length > 0 ? `${extra.join('')} ` : ''}${this.renderText(step.text)}</li>`;
  }

  private renderText(text: string): string {
    return text.replace(/\[(.*?):(.*?)\]/g, (match: string, type: string, text: string) => {
      return `<span class="guide-text-${type}">${text}</span>`;
    });
  }
}

export const guideService = new GuideService();