import { join, dirname } from 'node:path';

const root: string = 'pkg' in process ? dirname(process.execPath) : dirname(process.argv[1]);

export function fromRoot(file: string = '.') {
  return join(root, file);
}
