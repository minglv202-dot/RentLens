import test from 'node:test';import assert from 'node:assert/strict';import {demo,score,fixedCost,monthlyCost,filterListings,saveListing,validate} from '../model.js';
test('fixed and known monthly costs',()=>{assert.equal(fixedCost(demo[0]),1040);assert.equal(monthlyCost(demo[3]),825)});
test('budget filter',()=>assert.deepEqual(filterListings(demo,{budget:1050}).map(p=>p.id),['demo-1','demo-4']));
test('combined filters',()=>assert.equal(filterListings(demo,{bedrooms:2,epc:'B',favorites:true}).length,1));
test('price-only score favors cheaper listings',()=>{const w={price:100,location:0,energy:0,space:0};assert.ok(score(demo[3],w)>score(demo[1],w))});
test('missing values and zero weights',()=>{assert.equal(score({...demo[0],commute:null},{price:0,location:100,energy:0,space:0}),null);assert.equal(score(demo[0],{price:0,location:0,energy:0,space:0}),null)});
test('insert and update',()=>{const p={...demo[0],id:'new'};assert.equal(saveListing(demo,p).length,5);assert.equal(saveListing(demo,{...demo[0],rent:900})[0].rent,900)});
test('reject missing coords, invalid URL and negative cost',()=>{for(const p of [{lat:null},{url:'javascript:alert(1)'},{rent:-1}])assert.throws(()=>validate({...demo[0],...p}))});
test('unknown fees/area can remain unknown',()=>{const p={...demo[0],fees:null,area:null};assert.equal(validate(p),p);assert.equal(fixedCost(p),p.rent);assert.equal(score(p,{price:0,location:0,energy:0,space:100}),null)});
