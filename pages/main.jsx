import React from 'react';
import {createRoot} from 'react-dom/client';
import {usePathname} from './navigation';
import {openContent} from './content';
import {openProgress, withProgress} from './database';
import {ensureDbInitialized} from '@/db';
import {AppProvider} from '@/components/AppContext';
import AppShell from '@/components/AppShell';
import Home from '@/app/page';
import Stage from '@/app/stage/[id]/page';
import Tests from '@/app/tests/page';
import Exam from '@/app/tests/[id]/page';
import Profile from '@/app/profile/page';
import Review from '@/app/review/page';
import Quests from '@/app/quests/page';
import Phonemes from '@/app/phonemes/page';
import Live from '@/app/live/page';
import routes from 'linguapulse-routes';

const screens = {'/':Home, '/tests':Tests, '/profile':Profile, '/review':Review,
  '/quests':Quests, '/phonemes':Phonemes, '/live':Live};
function App() {
  const path = usePathname();
  let Screen = screens[path];
  if (/^\/stage\/\d+$/.test(path)) Screen = Stage;
  if (/^\/tests\/\d+$/.test(path)) Screen = Exam;
  React.useEffect(() => { window.scrollTo(0,0); }, [path]);
  return <AppShell>{Screen ? <Screen key={path}/> : <a href="#/">Kembali ke kurikulum</a>}</AppShell>;
}
const networkFetch = window.fetch.bind(window);
async function appFetch(input, init) {
  if (typeof input !== 'string' || !input.startsWith('/api/')) return networkFetch(input, init);
  const url = new URL(input, location.origin);
  const path = url.pathname.replace(/\/(\d+)(?=\/|$)/, '/[id]');
  const req = new Request(url, init);
  const handler = routes[path]?.[req.method];
  if (!handler) return Response.json({error:'Unknown route'}, {status:404});
  req.nextUrl = url;
  const id = /\/(\d+)(?:\/|$)/.exec(url.pathname)?.[1];
  return withProgress(() => handler(req, {params:{id}}));
}
async function start() {
  if (!navigator.locks || !window.indexedDB) throw new Error('Browser ini memerlukan dukungan IndexedDB dan Web Locks.');
  await Promise.all([openContent(), openProgress()]);
  await withProgress(ensureDbInitialized);
  window.fetch = appFetch;
  const root = createRoot(document.getElementById('root'));
  root.render(<AppProvider><App/></AppProvider>);
}
if (/^#s\d+-(ex|turn)\d+$/.test(location.hash)) {
  location.replace('./practice/index.html'+location.hash);
} else start().catch(error => {
  document.getElementById('root').textContent = 'Gagal membuka LinguaPulse. '+error.message+' Muat ulang untuk mencoba lagi.';
});
