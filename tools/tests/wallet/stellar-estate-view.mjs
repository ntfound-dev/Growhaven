import assert from 'node:assert/strict';
import {groupsFor} from '../../../app/chain/stellar-actions.mjs';
import {projectStellarEstate,cropStage,estateStations,nearestEstateFacility} from '../../../app/chain/stellar-estate-view.mjs';
assert.equal(projectStellarEstate(null),null);
assert.equal(projectStellarEstate({role:['Unselected'],starter:['Unclaimed']}),null);
const p={role:['Selected',['Farmer']],starter:['Claimed',{}],username:'farmer',gender:['Female'],coin:20,property_nft:7,crop:['Active',{item:'wheat',started:10n,ready:50n,watered:true}],inventory:{seed:4,empty:0}};
const v=projectStellarEstate(p);assert.equal(v.gender,'female');assert.equal(v.coin,20);assert.equal(v.crop.item,'wheat');assert.equal(cropStage(v.crop,30),.5);assert.equal(cropStage(v.crop,100),1);assert.deepEqual(v.stock,{seed:4});assert.equal(projectStellarEstate({...p,crop:['Empty']}).crop,null);
for(const role of ['Farmer','Rancher','Chef','Craftsman']){
 const stations=estateStations(groupsFor(role));
 for(const s of stations){assert.equal(nearestEstateFacility(stations,s.approachX,s.approachZ)?.id,s.id);assert.ok(s.approachZ<32);}
}
console.log('PASS confirmed state projection, crop timing and facility approaches');
