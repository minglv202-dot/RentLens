import {readFileSync} from 'node:fs';
const leads=JSON.parse(readFileSync('residences.json'));
import test from 'node:test';import assert from 'node:assert/strict';import {sources,filterResources} from '../resources.js';import {translate} from '../i18n.js';
test('unique, source-linked housing leads with positive listed prices',()=>{assert.equal(new Set(leads.map(l=>l.id)).size,leads.length);assert.equal(leads.length,14);assert.ok(leads.every(l=>l.rent>0&&l.url.startsWith('https://')&&l.note))});
test('resource links and filters',()=>{assert.equal(sources.length,11);assert.ok(sources.every(s=>s.url.startsWith('https://')));assert.equal(filterResources(leads,'Regina','Student room').length,1);assert.equal(filterResources(leads,'Regina','Apartment').length,0)});
test('translation and stable fallback',()=>{assert.equal(translate('zh','Saved'),'已保存');assert.equal(translate('en','Saved'),'Saved');assert.equal(translate('zh','EPC'),'EPC')});
