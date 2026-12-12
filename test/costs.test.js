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
import {readFileSync} from 'node:fs';
test('university rent already includes utilities; deposit and optional parking excluded',()=>{
 const rows=JSON.parse(readFileSync('residences.json')).filter(p=>p.provider==='KU Leuven');
 const p=rows.find(p=>p.id==='parijs');
 assert.equal(p.includedAdvance,155);
 assert.equal(p.optionalParking,126);
 for(const item of rows){
   assert.ok(complete(item));
   assert.equal(item.deposit,item.rent);
   assert.equal(subtotal(item),item.rent);
 }
});
