import { readFile } from 'node:fs/promises';
import { fromRoot } from './root';
import { parse } from 'yaml';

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
  md: string;
}

interface GuideParams {
  id: string;
  name: string;
  nextId: string | null;
  summary: string;
}

const GUIDES: GuideParams[] = [
  {
    id: 'act-1',
    name: 'Act 1',
    nextId: 'act-2',
    summary: 'Riverbank, Clearfell, Grelwood, Freythorn, Ogham village and Ogham Manor',
  },
  {
    id: 'act-2',
    name: 'Act 2',
    nextId: 'act-3',
    summary:
      'Vastiri desert with the Ardura Caravan, Keth, Valley of the Titans, Deshar and the Dreadnought',
  },
  {
    id: 'act-3',
    name: 'Act 3',
    nextId: 'act-4',
    summary:
      "Sandswept March and the jungle, Jiquani's Machinarium, the Drowned City, Temple of Kopec, Utzaal and Aggorat",
  },
  {
    id: 'act-4',
    name: 'Act 4',
    nextId: 'interlude-1',
    summary:
      'Kingsmarch and the islands (Whakapanu, Shrike Island, Isle of Kin, Kedge Bay, Eye of Hinekora, Arasthas, Ngakanu)',
  },
  {
    id: 'interlude-1',
    name: 'Interlude 1',
    nextId: 'interlude-2',
    summary: 'The Refuge, Scorched Farmlands, the Blackwood, Holten and Wolvenhold',
  },
  {
    id: 'interlude-2',
    name: 'Interlude 2',
    nextId: 'interlude-3',
    summary: 'The Khari Bazaar, Pools of Khatal, Sel Khari Sanctuary, the Galai Gates and Qimah',
  },
  {
    id: 'interlude-3',
    name: 'Interlude 3',
    nextId: null,
    summary: 'The Glade, Ashen Forest, Kriar Village, Kriar Peaks and the Cuachic Vault',
  },
];

class GuideService {
  private cache: Record<string, GuideRender> = {};

  async initialize() {
    for (const guide of GUIDES) {
      const fileContent: Guide = parse(
        await readFile(fromRoot(`data/content/${guide.id}.yml`), 'utf8'),
      );
      this.cache[guide.id] = {
        id: guide.id,
        name: guide.name,
        html: this.renderHTMLGuide(fileContent, guide.nextId),
        md: this.renderMarkdownGuide(fileContent),
      };
    }
  }

  getGuide(id: string): GuideRender {
    if (!(id in this.cache)) {
      throw new Error('Guide not found.');
    }
    return this.cache[id];
  }

  private renderHTMLGuide(content: Guide, nextId: string | null): string {
    return `
    ${content.zones.map((z) => this.renderHTMLZone(z)).join('')}
    ${
      nextId
        ? `<div class="act-cards act-cards-full">
      <a class="act-card" href="/${nextId}">Next section</a>
    </div>`
        : ''
    }
    `;
  }

  private renderHTMLZone(zone: GuideZone): string {
    return `<div class="guide-zone guide-zone-${zone.type}">
      <h3>${zone.name}</h3>
      <ul>${zone.steps.map((s) => this.renderHTMLStep(s)).join('')}</ul>
    </div>`;
  }

  private renderHTMLStep(step: GuideStep): string {
    const extra = [];
    if (step.optional) {
      extra.push('(Optional)');
    } else if (step.league) {
      extra.push('(Current league)');
    } else if (step.firstChar) {
      extra.push('(First character)');
    }
    return `<li class="guide-step-${step.type}"><img class="guide-step-icon" src="assets/type-${step.type}.svg" alt="Step type: ${step.type}">${extra.length > 0 ? `${extra.join('')} ` : ''}${this.renderHTMLText(step.text)}</li>`;
  }

  private renderHTMLText(text: string): string {
    return text.replace(/\[(.*?):(.*?)\]/g, (match: string, type: string, text: string) => {
      return `<span class="guide-text-${type}">${text}</span>`;
    });
  }

  private renderMarkdownGuide(content: Guide): string {
    return content.zones.map((z) => this.renderMarkdownZone(z)).join('\n\n');
  }

  private renderMarkdownZone(zone: GuideZone): string {
    return `## ${zone.name}\n\n${zone.steps.map((s) => this.renderMarkdownStep(s)).join('\n')}`;
  }

  private renderMarkdownStep(step: GuideStep): string {
    const extra = [];
    if (step.optional) {
      extra.push('(Optional)');
    } else if (step.league) {
      extra.push('(Current league)');
    } else if (step.firstChar) {
      extra.push('(First character)');
    }
    return `- ${extra.length > 0 ? `${extra.join('')} ` : ''}${this.renderMarkdownText(step.text)}`;
  }

  private renderMarkdownText(text: string): string {
    return text.replace(/\[(.*?):(.*?)\]/g, (match: string, type: string, text: string) => {
      return `**${text}**`;
    });
  }
}

export const guideService = new GuideService();
