import fs from 'fs';
import path from 'path';

const base = path.join(process.cwd(), 'content');

export function readContentFile(name: string): string | null {
  const file = path.join(base, name);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

export function countStageFiles() {
  const dir = path.join(base, 'stages');
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter(name => /^\d{4}\.json$/.test(name)).length : 0;
}
