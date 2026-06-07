import { readFile } from 'node:fs/promises';
import { fromRoot } from './root';

const cache: Record<string, string> = {};

function render(content: string, vars: Record<string, string>): string {
  return content.replace(/{{([a-zA-Z0-9:/._-]+)}}/g, (_, key) => {
    return key in vars ? vars[key] : '';
  });
}

/**
 * @param tpl the template fileName relative to resources/templates and without .html extension
 * @param vars variables to replace. Caller is RESPONSIBLE to SANITIZE the output.
 */
export async function renderTemplate(tpl: string, vars: Record<string, string> = {}): Promise<string> {
  if (!/^[a-zA-Z0-9_\-/]+$/.test(tpl)) {
    throw new Error(`Invalid template name: ${tpl}`);
  }
  if (!(tpl in cache)) {
    cache[tpl] = await readFile(fromRoot(`resources/templates/${tpl}.html`), 'utf-8');
  }
  return render(cache[tpl], vars);
}