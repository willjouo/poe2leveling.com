import { readFile } from 'node:fs/promises';
import { fromRoot } from './root';
import { parse } from 'yaml';
import { config } from './config';
import { siteInfo } from './site';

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
  summary: string;
  html: string;
  md: string;
}

interface GuideParams {
  id: string;
  name: string;
  nextId: string | null;
  summary: string;
}

const SITE_TITLE = 'Path of Exile 2 Campaign Guide';

/** Shared introduction of llms.txt and llms-full.txt. */
function llmsIntro(): string {
  const { gameVersion, gameVersionName, lastUpdate } = siteInfo();
  return `> Fast, minimal zone-by-zone walkthrough of the Path of Exile 2 campaign (Acts 1-4 and Interludes 1-3), up to date for patch ${gameVersion} "${gameVersionName}" (last updated ${lastUpdate}). Each step tells the player what to kill, loot, talk to or where to go next, so they level efficiently without missing key quests, permanent buffs or items.

Guides are split by zone, listed in the order they are played. Step prefixes:

- **(Optional)**: not required to progress, but usually worth doing (gems, buffs, items)
- **(Current league)**: league mechanic content, only relevant in the current league
- **(First character)**: only needed the first time an account plays the campaign

Names in bold are bosses, NPCs, zones, items or gems as named in game.`;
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
  private llmsTxt = '';
  private llmsFullTxt = '';

  async initialize() {
    const fullSections: string[] = [];
    for (const guide of GUIDES) {
      const fileContent: Guide = parse(
        await readFile(fromRoot(`data/content/${guide.id}.yml`), 'utf8'),
      );
      this.cache[guide.id] = {
        id: guide.id,
        name: guide.name,
        summary: guide.summary,
        html: this.renderHTMLGuide(fileContent, guide.nextId),
        md: this.renderMarkdownGuide(guide, fileContent, 1),
      };
      fullSections.push(this.renderMarkdownGuide(guide, fileContent, 2));
    }
    this.llmsTxt = this.renderLlmsTxt();
    this.llmsFullTxt = this.renderLlmsFullTxt(fullSections);
  }

  /** Guide ids, in campaign order. */
  getGuideIds(): string[] {
    return GUIDES.map((g) => g.id);
  }

  getLlmsTxt(): string {
    return this.llmsTxt;
  }

  getLlmsFullTxt(): string {
    return this.llmsFullTxt;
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

  private renderLlmsTxt(): string {
    const links = GUIDES.map((g) => `- [${g.name}](${config.siteUrl}/${g.id}.md): ${g.summary}`);
    return `# ${SITE_TITLE}

${llmsIntro()}

## Campaign

${links.join('\n')}

## Optional

- [Full campaign](${config.siteUrl}/llms-full.txt): every guide above in a single Markdown file
- [Home page](${config.siteUrl}/): HTML version of the site
- [Source code](${siteInfo().repoUrl}): report errors or suggest changes via issues or pull requests
`;
  }

  private renderLlmsFullTxt(sections: string[]): string {
    const toc = GUIDES.map((g) => `- ${g.name}: ${g.summary}`);
    return `# ${SITE_TITLE}

${llmsIntro()}

Contents:

${toc.join('\n')}

${sections.join('\n')}`;
  }

  private renderMarkdownGuide(guide: GuideParams, content: Guide, level: number): string {
    const zones = content.zones.map((z) => this.renderMarkdownZone(z, level + 1)).join('\n\n');
    return `${'#'.repeat(level)} ${guide.name}\n\nSource: ${config.siteUrl}/${guide.id}\n\n${zones}\n`;
  }

  private renderMarkdownZone(zone: GuideZone, level: number): string {
    return `${'#'.repeat(level)} ${zone.name}\n\n${zone.steps.map((s) => this.renderMarkdownStep(s)).join('\n')}`;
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
