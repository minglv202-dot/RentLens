import test from 'node:test';
import assert from 'node:assert/strict';
import {subtotal,complete} from '../costs.js';
test('bundles, incomplete bills, parking and deposit',()=>{
 const p={rent:750,fees:100,bills:'ffff',deposit:1500,listed:870};
 assert.equal(subtotal(p),870); assert.ok(complete(p));
 const q={rent:1200,fees:95,parking:100};
 assert.equal(subtotal(q),1395);assert.ok(!complete(q));
 const r={...q,water:10,internet:30,electricity:50,heating:0};
 assert.ok(complete(r));assert.equal(subtotal(r),1485);
});
