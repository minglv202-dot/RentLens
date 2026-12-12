import {readFileSync} from 'node:fs';
const leads=JSON.parse(readFileSync('residences.json'));
import test from 'node:test';
import assert from 'node:assert/strict';
import {demo} from '../model.js';

import {asPublicLead, filterCatalog, hasPartialCost, restoreSaved} from '../catalog.js';

test('migration hides untouched demo rows and keeps actual user records and edits', () => {
  const personal = {...demo[0], id:'personal-1'};
  const edited = {...demo[1], notes:'My viewing'};
  const favorited = {...demo[3], favorite:true};
  assert.deepEqual(restoreSaved([...demo, personal, edited, favorited]), [personal, edited, favorited]);
  assert.deepEqual(restoreSaved(null), []);
});
test('unified filters apply across public leads and personal listings', () => {
  const first = asPublicLead(leads[0], new Set(['public:regina']));
  const second = {...demo[0], id:'personal-1', rent:420, fees:60, type:'Student room'};
  const rows = [first, second];
  assert.deepEqual(filterCatalog(rows, {type:'Student room', budget:550}), rows);
  assert.deepEqual(filterCatalog(rows, {budget:500}), [second]);
  assert.deepEqual(filterCatalog(rows, {favorites:true}), rows);
  assert.equal(asPublicLead(leads[0], new Set()).favorite, false);
  assert.ok(hasPartialCost(first));
});
