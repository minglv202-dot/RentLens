import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reports, reportURL, stale} from '../availability.js';
test('recent open reports count distinct users only',()=>{
  const id='public:zim-KARD3';
  const title=new URL(reportURL(id)).searchParams.get('title');
  const issue=n=>({title,state:'open',created_at:'2026-12-10',user:{type:'User',id:n}});
  const now=Date.parse('2026-12-13');
  assert.equal(reports([issue(1),issue(1),issue(2),issue(3),{...issue(4),state:'closed'},
    {...issue(5),created_at:'2026-11-29'},{...issue(6),pull_request:{}}],now).get(id),3);
  assert.ok(stale('2026-11-29',now));
});
test('inventory integrity',()=>{
  const rows=JSON.parse(readFileSync('inventory.json','utf8'));
  assert.ok(rows.length && new Set(rows.map(r=>r.id)).size===rows.length);
  for(const r of rows){
    assert.ok(r.rent>0 && r.area>0 && r.bedrooms>0 && Date.parse(r.checked));
    const prefix={'www.zimmo.be':'zim-', 'www.immoweb.be':'imm-', 'kotwijs.be':'kot-'}[new URL(r.url).hostname]; assert.ok(prefix);
    assert.equal(r.id,prefix+r.url.split('/').pop());
  }
});
