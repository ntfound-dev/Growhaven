import assert from 'node:assert/strict';
import {groupsFor} from '../../../app/chain/stellar-actions.mjs';
import {projectStellarEstate,cropStage,estateStations,nearestEstateFacility,estateRoute,stellarHud,stellarWorkMotion} from '../../../app/chain/stellar-estate-view.mjs';
assert.equal(projectStellarEstate(null),null);
assert.equal(projectStellarEstate({role:['Unselected'],starter:['Unclaimed']}),null);
const p={role:['Selected',['Farmer']],starter:['Claimed',{}],username:'farmer',gender:['Female'],coin:20,property_nft:7,crop:['Active',{item:'wheat',started:10n,ready:50n,watered:true}],inventory:{seed:4,empty:0}};
const v=projectStellarEstate(p);assert.equal(v.gender,'female');assert.equal(v.coin,20);assert.equal(v.crop.item,'wheat');assert.equal(cropStage(v.crop,30),.5);assert.equal(cropStage(v.crop,100),1);assert.deepEqual(v.stock,{seed:4});assert.equal(projectStellarEstate({...p,crop:['Empty']}).crop,null);
for(const role of ['Farmer','Rancher','Chef','Craftsman']){
 const stations=estateStations(groupsFor(role));
 for(const s of stations){assert.equal(nearestEstateFacility(stations,s.approachX,s.approachZ)?.id,s.id);assert.ok(s.approachZ<32);}
}
console.log('PASS confirmed state projection, crop timing and facility approaches');

for(const role of ['Farmer','Rancher','Chef','Craftsman']){
 const stations=estateStations(groupsFor(role));
 for(const s of stations){const route=estateRoute(stations,{x:0,z:-20},s.id);assert.ok(route.length>1,s.id);assert.equal(route.at(-1).x,Math.round(s.approachX));assert.equal(route.at(-1).z,Math.round(s.approachZ));for(const point of route)assert.ok(!stations.some(l=>Math.abs(point.x-l.x)<l.w/2+.64&&Math.abs(point.z-l.z)<l.d/2+.59));}
}
assert.deepEqual(stellarHud(v).find(([k])=>k==='Coin'),['Coin',20]);assert.deepEqual(stellarHud(v).find(([k])=>k==='Seeds'),['Seeds',4]);
console.log('PASS collision-aware routes to every facility and role HUD');

assert.equal(stellarWorkMotion('crop_action',['Plant','wheat']).kind,'plant');
assert.equal(stellarWorkMotion('animal_action',[0,'Water','poultryFeed']).kind,'animal-water');
assert.equal(stellarWorkMotion('start_job',[0,'bread']).kind,'bake');
assert.equal(stellarWorkMotion('start_job',[0,'parts']).kind,'hammer');
assert.equal(stellarWorkMotion('start_job',[]),null);
assert.equal(stellarWorkMotion('npc_buy',['bread',1,4]),null);
console.log('PASS receipt-only work-motion selection');
