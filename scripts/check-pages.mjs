// Use an isolated browser profile. The production site receives no learner data.
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';

const base = process.argv[2];
if (!base) throw Error('Pass the published application URL.');
const browser = await chromium.launch({channel:'chrome', args:['--no-sandbox']});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror',err => errors.push(err.message));
  await page.goto(base);
  await page.getByRole('link',{name:'Mulai pelajaran pertama',exact:true}).click();
  await page.getByTestId('start-lesson-btn').click();
  const results = await page.evaluate(async () => {
    const call = async (path,body) => {
      const res = await fetch('/api/'+path,body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {});
      if (!res.ok) throw Error(path+': '+await res.text());
      return res.json();
    };
    const stages = await call('stages');
    const tests = await call('tests');
    const exam = await call('tests/2',{action:'generate'});
    const graded = await call('tests/2',{action:'grade', tasks:exam.tasks, responses:{}});
    const completed = await call('stage/1/complete',{accuracy:90});
    for (const path of ['profile','review','quests','placement','profile/export']) await call(path);
    return [stages.stages.length,tests.tests.length,exam.tasks.length,Boolean(graded.report), completed.earnedXp];
  });
  assert.equal(results[0],500);
  assert.equal(results[1],36);
  assert.ok(results[2]>0 && results[3] && results[4]>0);
  await page.goto(base+'#/tests/2');
  await page.getByRole('heading',{name:'Quick 5-Minute Spoken Fluency Practice'}).waitFor();
  await page.reload();
  await page.getByRole('link',{name:'Ruang belajar',exact:true}).first().waitFor();
  const persisted = await page.evaluate(async () => {
    const stages = await (await fetch('/api/stages')).json();
    const exams = await (await fetch('/api/tests')).json();
    return [stages.stages[0].status, exams.attempts.length];
  });
  assert.deepEqual(persisted,['completed',1]);
  assert.deepEqual(errors,[]);
  console.log('Passed: home, lesson start, 500 stages, 36 exams, grading, progress after reload, profile and practice APIs.');
} finally { await browser.close(); }
