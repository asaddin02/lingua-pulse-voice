import {build} from 'esbuild';
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const require = createRequire(import.meta.url);
const out = 'dist-pages';
const alias = Object.fromEntries(Object.entries({
  '@':'src', 'next/server':'browser-app/next-server.js', 'next/link':'browser-app/navigation.jsx',
  'next/navigation':'browser-app/navigation.jsx', '@/lib/content-files':'browser-app/content.js',
  '@/db/connection':'browser-app/database.js',
}).map(([key,target]) => [key,path.resolve(target)]));
alias['sql.js'] = require.resolve('sql.js');
const base = process.env.APP_BASE_PATH ?? '/lingua-pulse-voice';
async function files(dir) {
  const entries = await fs.readdir(dir,{withFileTypes:true});
  const children = await Promise.all(entries.map(entry => {
    const name = path.join(dir,entry.name);
    return entry.isDirectory() ? files(name) : [name];
  }));
  return children.flat();
}
await fs.mkdir(out,{recursive:true});
const routes = (await files('src/app/api')).filter(file => file.endsWith('/route.ts'));
const imports = routes.map((file,i) => `import * as r${i} from ${JSON.stringify(path.resolve(file))};`).join('\n');
const entries = routes.map((file,i) => JSON.stringify(file.slice(7,-9))+':r'+i);
const adapters = {name:'pages-runtime',setup(ctx) {
  ctx.onResolve({filter:/^linguapulse-routes$/}, () => ({path:'routes',namespace:'routes'}));
  ctx.onLoad({filter:/.*/,namespace:'routes'}, () => ({contents:imports+'\nexport default {'+entries.join(',')+'};',resolveDir:process.cwd()}));
  // Drizzle imports a native constructor for its optional file-open overload.
  // The app always supplies the initialized WASM connection.
  ctx.onResolve({filter:/^better-sqlite3$/}, () => ({path:'native',namespace:'unused'}));
  ctx.onLoad({filter:/.*/,namespace:'unused'}, () => ({contents:'export default class { constructor() {throw Error("Use the browser database connection")} }'}));
  ctx.onResolve({filter:/^@huggingface\/transformers$/}, () => ({path:'./whisper/transformers.min.js',external:true}));
}};
await build({entryPoints:['browser-app/main.jsx'],outdir:out,bundle:true,format:'esm',splitting:true,
  external:['fs','path','crypto'],minify:true,jsx:'automatic',target:'es2022',alias,plugins:[adapters],
  define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_APP_BASE_PATH':JSON.stringify(base),'process.env':'{}'},
  logLevel:'warning'});
const curriculum = {};
for (const file of await files('content')) {
  if (file.endsWith('.json') && !file.endsWith('speaking-translations.json')) {
    curriculum[path.relative('content',file)] = JSON.stringify(JSON.parse(await fs.readFile(file,'utf8')));
  }
}
await fs.writeFile(out+'/curriculum.json',JSON.stringify(curriculum));
await fs.copyFile(require.resolve('sql.js/dist/sql-wasm.wasm'), out+'/sql-wasm.wasm');
await fs.cp('public',out,{recursive:true});
// The Pages workflow prepares the Piper library before bundling the public app.
try {
  const phrases = JSON.parse(await fs.readFile('dist-voice/phrases.json', 'utf8'));
  const manifest = JSON.parse(await fs.readFile(out+'/audio/manifest.json', 'utf8'));
  for (const phrase of phrases) {
    const key = phrase.text.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
    manifest.entries[key] = '/audio/'+phrase.id+'.mp3';
  }
  await fs.writeFile(out+'/audio/manifest.json', JSON.stringify(manifest));
} catch (error) { if (error.code !== 'ENOENT') throw error; }
await fs.copyFile('browser-app/index.html',out+'/index.html');
await fs.mkdir(out+'/whisper',{recursive:true});
const dist = path.dirname(require.resolve('@huggingface/transformers'));
for (const file of await fs.readdir(dist)) {
  if (file === 'transformers.min.js' || file.startsWith('ort-wasm') && !file.endsWith('.map')) {
    await fs.copyFile(path.join(dist,file),path.join(out,'whisper',file));
  }
}
execFileSync(process.execPath,[require.resolve('tailwindcss/lib/cli.js'),'-i','src/app/globals.css','-o',out+'/app.css','--minify'],{stdio:'inherit'});
