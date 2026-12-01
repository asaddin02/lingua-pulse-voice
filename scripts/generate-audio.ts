/**
 * Optional dev-time TTS audio pre-renderer.
 * Pre-renders stage listening/speaking sentences to public/audio/*.wav (using local espeak-ng or macOS say)
 * and writes public/audio/manifest.json. The app prefers pre-rendered audio and falls back to speechSynthesis.
 *
 * Usage:
 *   npm run audio:generate -- --start=1 --end=10
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import { StageContentFile } from '../src/lib/types';

const STAGES_DIR = path.join(process.cwd(), 'content', 'stages');
const AUDIO_DIR = path.join(process.cwd(), 'public', 'audio');
const MANIFEST_PATH = path.join(AUDIO_DIR, 'manifest.json');

function normalizeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashText(text: string): string {
  return crypto.createHash('sha1').update(normalizeKey(text)).digest('hex').slice(0, 12);
}

function detectTtsEngine(): 'espeak-ng' | 'espeak' | 'say' | null {
  for (const bin of ['espeak-ng', 'espeak', 'say'] as const) {
    try {
      execFileSync('which', [bin], { stdio: 'ignore' });
      return bin;
    } catch {
      // try next
    }
  }
  return null;
}

function renderPhrase(engine: 'espeak-ng' | 'espeak' | 'say', text: string, outPath: string) {
  if (engine === 'say') {
    execFileSync('say', ['-o', outPath, '--data-format=LEI16@22050', text]);
  } else {
    execFileSync(engine, ['-v', 'en-us', '-s', '150', '-w', outPath, text]);
  }
}

function main() {
  const args = process.argv.slice(2);
  const getNum = (flag: string, def: number) => {
    const found = args.find((a) => a.startsWith(`${flag}=`));
    return found ? Number(found.split('=')[1]) : def;
  };
  const start = getNum('--start', 1);
  const end = getNum('--end', 50);

  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  let manifest: { version: number; engine: string; entries: Record<string, string> } = {
    version: 1,
    engine: 'none',
    entries: {},
  };

  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));
    } catch {
      // start fresh
    }
  }

  const engine = detectTtsEngine();
  if (!engine) {
    console.log(
      'No local TTS engine (espeak-ng, espeak, say) found. Writing empty manifest; browser speechSynthesis fallback will be used.'
    );
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf-8');
    return;
  }

  manifest.engine = engine;
  let rendered = 0;

  for (let id = start; id <= end; id++) {
    const stagePath = path.join(STAGES_DIR, `${String(id).padStart(4, '0')}.json`);
    if (!fs.existsSync(stagePath)) continue;
    const stage = JSON.parse(fs.readFileSync(stagePath, 'utf-8')) as StageContentFile;
    const phrases: string[] = [];

    for (const ex of stage.exercises) {
      if (ex.type === 'listen_type' || ex.type === 'speak_phrase') {
        phrases.push(ex.targetSentence);
      } else if (ex.type === 'minimal_pair_listening' && ex.minimalPair) {
        phrases.push(ex.minimalPair.targetWord);
        phrases.push(ex.minimalPair.contrastWord);
      }
    }

    for (const phrase of phrases) {
      const key = normalizeKey(phrase);
      if (!key || manifest.entries[key]) continue;
      const filename = `${hashText(key)}.wav`;
      const outPath = path.join(AUDIO_DIR, filename);
      if (!fs.existsSync(outPath)) {
        renderPhrase(engine, phrase, outPath);
        rendered++;
      }
      manifest.entries[key] = `/audio/${filename}`;
    }
  }

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf-8');
  console.log(`Audio generation complete (${engine}): rendered ${rendered} new clips, ${Object.keys(manifest.entries).length} total in manifest.`);
}

main();
