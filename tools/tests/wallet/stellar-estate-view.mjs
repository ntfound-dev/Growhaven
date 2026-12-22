import assert from 'node:assert/strict';
import {groupsFor} from '../../../app/chain/stellar-actions.mjs';
import {projectStellarEstate,cropStage,estateStations,nearestEstateFacility,estateRoute,stellarHud,stellarWorkMotion,interiorFacility} from '../../../app/chain/stellar-estate-view.mjs';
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

import {projectStellarApiary,apiaryChoices} from '../../../app/chain/stellar-apiary-view.mjs';
const bees=projectStellarApiary({water:4,hives:{15:21,17:0,18:999},colonies:{21:{hive:15,health:90,population:1000,ready:500n,wax_ready:true},22:{hive:0,ready:0n}}});
assert.equal(bees.water,4);assert.equal(bees.slots[0].colony,21);assert.equal(bees.slots[2].colony,null);assert.equal(bees.slots[0].status.ready,500);assert.equal(bees.slots[0].status.waxReady,true);
assert.deepEqual(apiaryChoices(bees,'assign_colony','Colony NFT ID').map(c=>c.value),[22]);assert.deepEqual(apiaryChoices(bees,'bee_action','Colony NFT ID').map(c=>c.value),[21]);assert.deepEqual(apiaryChoices(bees,'split_colony','Empty hive NFT ID').map(c=>c.value),[17]);assert.deepEqual(projectStellarApiary(null).slots,[]);assert.equal(stellarWorkMotion('bee_action',[21,'Honey']).kind,'bee-honey');assert.equal(stellarWorkMotion('bee_action',[]),null);
console.log('PASS apiary reciprocal ownership, readiness and eligible NFT choices');

const kitchenLots=estateStations(groupsFor('Chef'));assert.equal(kitchenLots.filter(s=>s.id==='cafe').length,1);for(const id of ['oven','prep','stove','drinks','pantry'])assert.ok(!kitchenLots.some(s=>s.id===id));assert.equal(interiorFacility({id:'oven',kind:'bake'},'cafe').facility,'oven');assert.equal(interiorFacility({id:'fridge',kind:'fridge'},'cafe').facility,'pantry');assert.equal(interiorFacility({id:'workshop-tools'},'workshop').fixture,'tools');
console.log('PASS unified Chef workplace and station-specific interaction mapping');

import {stellarWorkProp,stellarWorkPose} from '../../../app/player/stellar-work-motion.mjs';
assert.equal(stellarWorkProp(stellarWorkMotion('crop_action',['Water','wheat'])),'can');
assert.equal(stellarWorkProp(stellarWorkMotion('bee_action',[21,'Smoke'])),'ranch:smokeHive');
assert.equal(stellarWorkProp(stellarWorkMotion('start_job',[0,'parts'])),'hammer');
assert.equal(stellarWorkProp(stellarWorkMotion('start_job',[0,'bread'])),'tray');
assert.equal(stellarWorkMotion('animal_action',[7,'Collect','hay']).animalSlot,7);
assert.equal(stellarWorkProp(null),null);assert.equal(stellarWorkPose('plant',0).blend,0);assert.equal(stellarWorkPose('plant',1.8).blend,0);assert.ok(stellarWorkPose('plant',.9).knee>0);assert.ok(stellarWorkPose('water',.9).tilt<0);
console.log('PASS shared work-prop mapping and bounded joint poses');

import {tradeActions,tradeSummary} from '../../../app/chain/stellar-trade-view.mjs';
import {stellarLessons} from '../../../app/ui/stellar-handbook.mjs';
const buyer='buyer',seller='seller',order={id:4,buyer,seller:['None'],item:'wheat',quantity:2,reward:5,deadline:1000n,status:['Open'],workshop:false},participant={coin:10,accepted_orders:0,role:['Selected',['Farmer']],inventory:{wheat:2}};
assert.equal(tradeActions('order',order,buyer,participant,500)[0].op,'cancel_order');assert.equal(tradeActions('order',order,seller,participant,500)[0].op,'accept_order');
assert.deepEqual(tradeActions('order',{...order,seller:['Assigned',seller],status:['Accepted']},seller,participant,500).map(a=>a.op),['deliver_order','release_order']);
assert.equal(tradeActions('order',order,seller,participant,1001)[0].op,'expire_order');
assert.equal(tradeActions('nft',{id:7,seller,price:4,nonce:2,deadline:1000n},buyer,participant,500)[0].args[2],4);assert.match(tradeSummary('order',order).join(' '),/5 Coin/);
for(const role of ['Farmer','Rancher','Chef','Craftsman'])for(const [id] of stellarLessons(role))assert.ok(groupsFor(role).some(g=>g.id===id));
console.log('PASS trade lifecycle eligibility and read-only profession handbook');

import {warehouseView,shelfQuantity} from '../../../app/chain/stellar-estate-view.mjs';
const storage=warehouseView({warehouse:24,inventory:{seed:4,wheat:3,bellPepper:2,bellPepperSeed:1},order_reserved:2,barter_locked:1,tool_nfts:{hoe:12},tool_charges:{hoe:9}});
assert.equal(storage.used,10);assert.equal(storage.reserved,3);assert.equal(storage.available,11);assert.deepEqual(storage.tools,[{kind:'hoe',id:12,uses:9}]);
assert.equal(shelfQuantity(storage.stock,'seeds'),4);assert.equal(shelfQuantity(storage.stock,'pepper'),2);assert.equal(shelfQuantity(storage.stock,'pepperSeeds'),1);assert.equal(shelfQuantity(storage.stock,'eggs'),0);
for(const role of ['Farmer','Rancher','Chef','Craftsman'])assert.ok(estateStations(groupsFor(role)).some(s=>s.id==='warehouse'));
console.log('PASS warehouse reservation accounting and Stellar shelf projection');

import {projectStellarWardrobe,cosmeticAction} from '../../../app/chain/stellar-wardrobe-view.mjs';
import {outfitFromPortfolio} from '../../../app/player/cosmetic-rig-v015.mjs';
const outfit=projectStellarWardrobe({items:{7:'founderJacket',8:'strawHat',9:'founderBadge'},equipped:{2:7,5:9},pack_mask:0});
assert.equal(outfit.items.length,3);assert.equal(outfitFromPortfolio(outfit).top.kind,'founderJacket');assert.equal(outfitFromPortfolio(outfit).accessory.kind,'founderBadge');assert.deepEqual(cosmeticAction(outfit.items[0]),{op:'unequip_cosmetic',args:[2]});assert.deepEqual(cosmeticAction(outfit.items[1]),{op:'equip_cosmetic',args:[8]});
assert.throws(()=>projectStellarWardrobe({items:{7:'strawHat'},equipped:{2:7}}));assert.throws(()=>projectStellarWardrobe({items:{7:'unknown'},equipped:{}}));assert.throws(()=>projectStellarWardrobe(null));assert.deepEqual(projectStellarWardrobe({items:{},equipped:{}}).items,[]);
console.log('PASS confirmed wardrobe mapping, equipped ownership and shared cosmetic rig');

import {stellarVillageStations} from '../../../app/chain/stellar-estate-view.mjs';
const publicLots=stellarVillageStations(groupsFor('Farmer','village'));assert.deepEqual(publicLots.map(s=>s.id),['market','orders','assets','quests','return-estate']);
for(const role of ['Rancher','Chef','Craftsman'])assert.deepEqual(stellarVillageStations(groupsFor(role,'village')),publicLots);
assert.ok(estateRoute(publicLots,{x:0,z:-20},'return-estate').length>1);
console.log('PASS fixed Public Village layout, public facility scope and return portal');

import {stellarAssetMetadata} from '../../../app/chain/stellar-nft-metadata.mjs';
const metaOwner='G'+'A'.repeat(55);
for(const type of ['Character','Property','Tool','Animal','Colony','Hive','Cosmetic','Fence','Lamp']){
 const data=stellarAssetMetadata(7,{class:[type],kind:type==='Animal'?'hen':type==='Property'?'land':'testKind',transferable:type!=='Character',grade:0},metaOwner);
 assert.equal(data.properties.onchain_uri,false);assert.equal(data.properties.owner,metaOwner);assert.match(data.image,/^\.\/assets\/nft\/[a-z]+\.svg$/);
}
assert.throws(()=>stellarAssetMetadata(7,{class:['Unknown'],kind:'x',transferable:true,grade:0},metaOwner));assert.throws(()=>stellarAssetMetadata(7,{class:['Tool'],kind:'../x',transferable:true,grade:0},metaOwner));
console.log('PASS Stellar class metadata and artwork scope');

import {breedingChoices} from '../../../app/chain/stellar-breeding-view.mjs';
const herd={animal_nfts:{0:101,1:204,2:305,3:406,4:501,5:502},animals:{
 0:{kind:'hen',male:false},1:{kind:'hen',male:true},2:{kind:'cow',male:false},
 3:{kind:'cow',male:true},4:{kind:'hen',male:false},5:{kind:'hen',male:true}
},breeding:{}};
assert.deepEqual(breedingChoices(herd,101).mothers.map(x=>x.value),[101,305,501]);
assert.deepEqual(breedingChoices(herd,101).fathers.map(x=>x.value),[204,502]);
assert.deepEqual(breedingChoices(herd,305).fathers.map(x=>x.value),[406]);
assert.deepEqual(breedingChoices({...herd,breeding:{hen:{mother:101,father:204}}}).mothers.map(x=>x.value),[305]);
assert.deepEqual(breedingChoices({animal_nfts:{0:101},animals:{0:{kind:'hen',male:false}}}).fathers,[]);
assert.deepEqual(breedingChoices(null),{mothers:[],fathers:[]});
for(const role of ['Farmer','Rancher','Chef','Craftsman']){
 const home=groupsFor(role).find(g=>g.id==='home');
 assert.equal(home.rows.some(r=>r.operation==='expand_facility'),['Chef','Craftsman'].includes(role));
}
console.log('PASS breeding uses owned NFT IDs and compatible parents; role-scoped workplace expansion');

import {fieldCards,animalCards,jobCards,productionSlots} from '../../../app/chain/stellar-production-view.mjs';
const fieldOwner={property_nft:7,land_nfts:{1:41,2:42},crop:['Active',{item:'corn',ready:200n}],extra_crops:{2:['Active',{item:'wheat',ready:80n}]}};
assert.deepEqual(fieldCards(fieldOwner,100).map(x=>[x.value,x.item,x.active]),[[0,'corn',true],[1,null,false],[2,'wheat',true]]);
assert.deepEqual(fieldCards(null),[]);
assert.deepEqual(animalCards({animal_nfts:{4:100},animals:{4:{kind:'hen'},9:{kind:'cow'}}}).map(x=>x.value),[4]);
const maker={facility_slots:4,jobs:{0:{item:'parts',ready:80n},1:{item:'hoe',ready:200n},2:{item:'fence',ready:80n}}};
const workshop=groupsFor('Craftsman').find(g=>g.id==='workshop');
const slots=op=>productionSlots(maker,workshop,workshop.rows.find(r=>r.operation===op),100).map(x=>x.value);
assert.deepEqual(slots('start_job'),[3]);assert.deepEqual(slots('collect_job'),[0]);assert.deepEqual(slots('finish_equipment'),[1]);assert.deepEqual(slots('finish_fence'),[2]);
assert.equal(jobCards({...maker,facility_slots:100}).length,0);
const oven=groupsFor('Chef').find(g=>g.id==='oven');
assert.deepEqual(productionSlots({facility_slots:3,jobs:{0:{item:'bread',ready:1},1:{item:'soup',ready:1}}},oven,oven.rows.find(r=>r.operation==='collect_job')).map(x=>x.value),[0]);
console.log('PASS owned fields and animals, free production slots and station-specific collection');

import {dailyEligibility,rankPeriod,dateDay} from '../../../app/chain/stellar-quest-view.mjs';
const daily={day:21000n,item:'wheat',price:2,completed:2,traded:true,registered:false};
assert.equal(dailyEligibility(daily,{inventory:{wheat:1}}).eligible,true);
assert.equal(dailyEligibility({...daily,registered:true},{inventory:{wheat:1}}).eligible,false);
assert.equal(dailyEligibility({...daily,traded:false},{inventory:{wheat:1}}).eligible,false);
assert.equal(dailyEligibility(daily,{inventory:{}}).eligible,false);
assert.equal(rankPeriod('Wealth',undefined),0n);assert.equal(rankPeriod('Farmer',21001),3000n);
assert.equal(dateDay('1970-01-01'),1);assert.equal(dateDay('2026-02-30'),null);
console.log('PASS daily quest eligibility, UTC day and ranking period');

import {cropChoices,animalFeedChoices,cafeTickets,cafeMenu} from '../../../app/chain/stellar-production-view.mjs';
assert.deepEqual(cropChoices(fieldOwner,0,['wheat','corn']).items,['corn']);
assert.ok(!cropChoices(fieldOwner,0,['wheat']).actions.includes('HarvestStraw'));
assert.deepEqual(cropChoices(fieldOwner,1,['wheat']).actions,['Plant']);
assert.ok(cropChoices(fieldOwner,2,['wheat']).actions.includes('HarvestStraw'));
assert.deepEqual(animalFeedChoices(herd,2),['hay','cattleFeed']);
assert.deepEqual(animalFeedChoices(herd,0),['poultryFeed']);
const cafeOwner={inventory:{bread:2},cafe:{menu:{bread:5,soup:4},tickets:{0:{id:55,item:'bread',price:5,ready:80n,until:200n,served:false},1:{id:56,item:'soup',price:4,ready:1n,until:90n,served:false},2:{id:57,item:'bread',price:5,ready:1n,until:300n,served:true}}}};
assert.deepEqual(cafeTickets(cafeOwner,100).map(q=>q.value),[55]);
assert.deepEqual(cafeMenu(cafeOwner).map(m=>m.stock),[2,0]);
for(const role of ['Farmer','Rancher','Chef','Craftsman']){
 const fixture=groupsFor(role).find(g=>g.id==='equipment').rows.find(r=>r.operation==='install_workshop');
 assert.deepEqual(fixture?.fields[0].options,role==='Chef'?['cafeTable']:role==='Rancher'?['henTrough','cowTrough']:undefined);
}
console.log('PASS crop identity, species feed, café ticket IDs and role-scoped fixtures');

import {ownedTools,repairOffer,ingredientView} from '../../../app/chain/stellar-equipment-view.mjs';
const repairPlayer={coin:12,tool_nfts:{hoe:71},tool_charges:{hoe:45},inventory:{wood:2}};
const makerAddress='G'+'A'.repeat(55),quote={maker:makerAddress,id:71,price:4,nonce:2,uses:45,max:50};
assert.deepEqual(ownedTools(repairPlayer).map(x=>x.value),[71]);
assert.deepEqual(repairOffer(quote,makerAddress,71,repairPlayer),{args:[makerAddress,71,4,2,45],price:4,uses:45,restored:50,affordable:true});
assert.equal(repairOffer({...quote,id:72},makerAddress,71,repairPlayer),null);
assert.equal(repairOffer({...quote,uses:50},makerAddress,71,repairPlayer),null);
assert.equal(repairOffer(quote,makerAddress,71,{...repairPlayer,coin:1}).affordable,false);
assert.equal(ingredientView({seconds:60n,inputs:[{item:'wood',quantity:1},{item:'wood',quantity:2}]},repairPlayer).available,false);
assert.equal(ingredientView({seconds:60n,inputs:[{item:'wood',quantity:2}]},repairPlayer).available,true);
assert.equal(ingredientView({seconds:60n,inputs:[{item:'wood',quantity:0}]},repairPlayer),null);
console.log('PASS owned repair equipment, fresh quote projection and ingredient totals');

import {commodities,marketCreation,reviewTrade} from '../../../app/chain/stellar-market-preflight.mjs';
const escrowPlayer={...participant,warehouse:24,order_reserved:2,barter_locked:1,open_orders:0,open_barters:0};
assert.ok(!commodities.includes('fence')&&!commodities.includes('seed')&&commodities.includes('coffeeDrink'));
assert.match(marketCreation('create_order',['wheat',2,6,600n,false],escrowPlayer),/lock 6 Coin/);
assert.equal(marketCreation('create_order',['wheat',2,11,600n,false],escrowPlayer),null);
assert.equal(marketCreation('create_order',['wheat',20,2,600n,false],escrowPlayer),null);
assert.equal(marketCreation('create_order',['wheat',1,2,600n,true],escrowPlayer),null);
assert.equal(marketCreation('create_barter',['wheat','wheat',1,1,600n],escrowPlayer),null);
assert.match(marketCreation('create_barter',['wheat','eggs',2,1,600n],escrowPlayer),/in escrow/);
const listed={id:7,seller,owner:seller,asset:{kind:'hoe',transferable:true},price:4,nonce:2,deadline:1000n};
assert.deepEqual(reviewTrade('buy_nft',[7],listed,buyer,escrowPlayer,500).args,[7,2,4]);
assert.equal(reviewTrade('buy_nft',[7,1,4],listed,buyer,escrowPlayer,500),null);
assert.equal(reviewTrade('buy_nft',[7,2,3],listed,buyer,escrowPlayer,500),null);
assert.equal(reviewTrade('buy_nft',[7],{...listed,owner:buyer},buyer,escrowPlayer,500),null);
assert.equal(reviewTrade('accept_order',[4],{...order,status:['Cancelled']},seller,escrowPlayer,500),null);
assert.match(reviewTrade('accept_order',[4],order,seller,escrowPlayer,500).label,/5 Coin reward/);
console.log('PASS escrow capacity, commodity allowlist, exact NFT quote and trade revalidation');

import {settlementView} from '../../../app/chain/stellar-settlement-view.mjs';
const disabledSettlement={enabled:false,checkout:false,custody:null,position:null,treasury:null,state:{available:0n,funded:0n,paid:0n,coin_spent:0n}};
assert.equal(settlementView(disabledSettlement).status,'disabled');
assert.equal(settlementView({...disabledSettlement,enabled:true}).status,'unexpected');
assert.equal(settlementView({...disabledSettlement,custody:{token:'unexpected'}}).status,'unexpected');
assert.equal(settlementView({...disabledSettlement,state:{...disabledSettlement.state,paid:1n}}).status,'unverified');
console.log('PASS settlement disabled, unexpected and unverifiable status');

import {npcItems,npcOffer,cafeOffer} from '../../../app/chain/stellar-market-preflight.mjs';
const npcPlayer={...escrowPlayer,coin:20,inventory:{wheat:2,seed:3},role:['Selected',['Farmer']]};
assert.deepEqual(npcItems('npc_sell',npcPlayer),['wheat']);
assert.equal(npcOffer('npc_buy','seed',6,[4,0],npcPlayer),null);
assert.equal(npcOffer('npc_buy','fertilizer',5,[5,3],{...npcPlayer,coin:50}),null);
assert.deepEqual(npcOffer('npc_buy','seed',2,[4,0],npcPlayer).args,['seed',2,4]);
assert.equal(npcOffer('npc_sell','wheat',3,[7,6],npcPlayer),null);
assert.match(npcOffer('npc_sell','wheat',2,[7,6],npcPlayer).label,/12 Coin/);
const openChef={role:['Selected',['Chef']],username:'ChefOne',cafe:{open:true,menu:{bread:5}},inventory:{bread:1}};
assert.deepEqual(cafeOffer('cafe_buy','chef','bread',openChef,'buyer',npcPlayer).args,['chef','bread',5]);
assert.equal(cafeOffer('cafe_buy','buyer','bread',openChef,'buyer',npcPlayer),null);
assert.equal(cafeOffer('cafe_dine','chef','bread',{...openChef,cafe:{...openChef.cafe,open:false}},'buyer',npcPlayer),null);
console.log('PASS NPC catalog, stock/capacity and fresh cafe menu preflight');

import {quickProductionActions} from '../../../app/chain/stellar-production-view.mjs';
const shortcuts=quickProductionActions('Farmer',{property_nft:1,crop:['Active',{item:'corn',ready:100}]});
assert.ok(shortcuts.some(a=>a[0]==='Harvest corn'&&a[2][1]==='corn'));
assert.ok(!shortcuts.some(a=>a[0]==='Plant wheat'));
assert.deepEqual(quickProductionActions('Rancher',{animals:{2:{kind:'cow'}},animal_nfts:{2:42}})[0][2],[2,'Water','hay']);
assert.deepEqual(quickProductionActions('Chef',{facility_slots:2,jobs:{0:{item:'soup',ready:100}}})[0][2],[1,'bread']);
assert.deepEqual(quickProductionActions('Craftsman',{facility_slots:1,jobs:{0:{item:'parts',ready:100}}}),[['Collect parts','collect_job',[0]]]);
assert.deepEqual(quickProductionActions('Chef',{facility_slots:1,jobs:{0:{item:'soup',ready:100}}}),[]);
console.log('PASS state-bound quick actions and occupied job slots');

import {scopeStellarFacility} from '../../../app/chain/stellar-production-view.mjs';
{
const workshopGroup=groupsFor('Craftsman').find(g=>g.id==='workshop');
const oven=groupsFor('Chef').find(g=>g.id==='oven');
const drinks=groupsFor('Chef').find(g=>g.id==='drinks');
const scopedSaw=scopeStellarFacility(workshopGroup,'saw');
assert.equal(scopedSaw.label,'Saw table');
assert.deepEqual(scopedSaw.rows.find(r=>r.operation==='start_job').fields[1].options,['fence','plank']);
assert.deepEqual(scopeStellarFacility(workshopGroup,'materials').rows,[]);
const pickup=scopeStellarFacility(workshopGroup,'pickup');
assert.deepEqual(pickup.rows.map(r=>r.operation),['collect_job','finish_equipment','finish_fence']);
assert.equal(productionSlots({facility_slots:1,jobs:{0:{item:'parts',ready:100}}},pickup,{operation:'collect_job'})[0].value,0);
assert.equal(scopeStellarFacility(oven,'oven').label,'Oven');
assert.deepEqual(scopeStellarFacility(drinks,'sink').rows.map(r=>r.operation),['gather_kitchen_water']);
assert.ok(!scopeStellarFacility(drinks,'coffee').rows.some(r=>r.operation==='gather_kitchen_water'));
console.log('PASS canonical appliance and workshop panels are scoped to the interacted fixture');

}
import {canonicalStellarEstate} from '../../../app/chain/stellar-estate-view.mjs';
import {estateDefinition,ESTATE_SCALE} from '../../../app/world/profession-estates.mjs';
for(const role of ['Chef','Craftsman']){
 const layout=canonicalStellarEstate(groupsFor(role)),def=estateDefinition(role.toLowerCase()),work=layout.stations.find(s=>s.id===(role==='Chef'?'cafe':'workshop')),station=def.stations.find(s=>s.id===def.facility);
 assert.deepEqual([work.x,work.z],[station.x*ESTATE_SCALE,station.z*ESTATE_SCALE]);
 assert.deepEqual(layout.spawn,def.spawn);
 assert.ok(layout.stations.some(s=>s.id==='visit-village'));
 assert.ok(!layout.stations.some(s=>['market','orders','assets','quests'].includes(s.id)));
 for(const lot of layout.stations)assert.ok(estateRoute(layout.stations,layout.spawn,lot.id).length>1,lot.id);
}
console.log('PASS canonical Chef and Craftsman main layout, village gate and routes');
