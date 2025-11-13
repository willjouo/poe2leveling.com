import { readFile, writeFile } from "fs/promises";
import * as minify from 'html-minifier-terser';
import { join } from "path";

export interface PageSettings {
  outputFile: string;
  minify: boolean;
  vars: {
    siteName: string;
    url: string;
    pageTitle: string;
    pageDescription: string;
    author: string;
    socialTitle: string;
    socialDescription: string;
    ldjson: string;
    content: string;
  }
}

export async function renderFullPage(opt: PageSettings) {
  let output = await readFile(join(__dirname, 'assets/template.html'), 'utf8');
  for (let key in opt.vars) {
    output = output.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), opt.vars[key]);
  }
  if (opt.minify) {
    output = await minify.minify(output, {
      caseSensitive: false,
      collapseWhitespace: true,
      removeComments: true
    });
  }
  writeFile(opt.outputFile, output, 'utf8');
}