import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateFeed, validateProgress, experimentsIn, safeURL } from '../public/ai-daily/app.js';

const feed = JSON.parse(readFileSync(new URL('../public/ai-daily/briefings.json',import.meta.url),'utf8'));
test('published feed is valid and links to HTTPS primary sources',()=>{
  assert.equal(validateFeed(feed),feed);
  assert.ok(experimentsIn(feed).length >= 1);
  assert.equal(safeURL('javascript:alert(1)'),null);
  assert.equal(safeURL('https://user:password@example.com'),null);
  const bad = structuredClone(feed); bad.briefings[0].updates[0].sources[0].url='data:text/html,test';
  assert.throws(()=>validateFeed(bad));
});
test('stable experiment IDs deduplicate across days without losing saved completion',()=>{
  const next = structuredClone(feed); const later = structuredClone(next.briefings[0]); later.date='2026-12-17';
  later.updates[0].experiment.title='Updated steps for the same experiment'; next.briefings.push(later);
  const tasks=experimentsIn(validateFeed(next));
  assert.equal(tasks.length,experimentsIn(feed).length);
  const progress=validateProgress({schemaVersion:1,items:{[tasks[0].id]:{done:true,note:'Measured, not assumed.',updatedAt:'2026-12-16T18:00:00Z'}}});
  assert.equal(progress.items[tasks[0].id].done,true);
  assert.equal(progress.items[tasks[0].id].note,'Measured, not assumed.');
  assert.equal(tasks.find(t=>t.id===later.updates[0].experiment.id).title,'Updated steps for the same experiment');
});
test('invalid imports and duplicate briefing dates cannot replace valid data',()=>{
  assert.throws(()=>validateProgress({schemaVersion:1,items:{task:{done:'yes',note:''}}}));
  assert.throws(()=>validateProgress(JSON.parse('{"schemaVersion":1,"items":{"__proto__":{"done":true,"note":""}}}')));
  const duplicate=structuredClone(feed); duplicate.briefings.push(duplicate.briefings[0]);
  assert.throws(()=>validateFeed(duplicate));
});
