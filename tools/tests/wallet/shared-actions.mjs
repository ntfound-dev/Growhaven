import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {encodeCommand,encodeRead} from '../../../packages/wallet/stellar/codec.mjs';
import {createWorldSceneSession} from '../../../app/chain/world-wallet.mjs';
import {createVillageSession} from '../../../app/chain/village-session.mjs';
import {stellarHome,stellarCommand} from '../../../app/chain/stellar-gameplay.mjs';
import {stellarVillageAdapter,rememberStellarAccount,villageProfile} from '../../../app/chain/stellar-village.mjs';
const sdk=createRequire(resolve(process.env.STELLAR_SDK_DIR??'packages/wallet/stellar','package.json'))('@stellar/stellar-sdk');
const actor=sdk.Keypair.random().publicKey(),storage=new Map();
Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)}});
rememberStellarAccount(actor);
for(const [role,action,args,operation,values] of [
 ['Farmer','PlantLandCrop',[0,'wheat'],'crop_action',['Plant','wheat']],
 ['Rancher','WaterLivestock',[12],'animal_action',[2,'Water','hay']],
 ['Chef','StartRecipe',[0,'bread'],'start_job',[0,'bread']],
 ['Craftsman','StartCraft',[0,'parts'],'start_job',[0,'parts']],
 ['Chef','SetCafeOpen',[true],'cafe_open',[true]],
 ['Craftsman','UpgradeFacility',['Craftsman'],'expand_facility',[]],
 ['Farmer','PlantLandCropBatch',['corn',1],'field_batch',[1,'Plant','corn']],
 ['Rancher','BuyRanchExpansion',['apiaryLand'],'ranch_expand',['beeColony']],
 ['Rancher','BuyBeehive',[],'buy_hive',[]],
 ['Rancher','BuyBeeColony',[],'buy_colony',[]],
 ['Rancher','RenewQueen',[17],'bee_action',[17,'Queen']],
 ['Rancher','StartLivestockBreeding',[12,17],'start_breeding',[12,17]],
 ['Chef','StartRecipeBatch',['bread',2],'start_job_batch',[2,'bread']],
 ['Craftsman','StartCraftBatch',['parts',4],'start_job_batch',[4,'parts']],
 ['Craftsman','FinishFarmTool',[0],'finish_equipment',[0]],
 ['Farmer','Recover',['rest'],'recover',['Rest']]
]){
 let pending=null,requests=0,approved=0,reads=0,checks=0;
 const player={username:'Grow',role:['Selected',[role]],starter:['Claimed'],property_nft:7,facility_slots:3,inventory:{wheat:3,wood:4},animals:{2:{kind:'cow'}},animal_nfts:{2:12}};
 const profile=villageProfile(actor,player);
 assert.ok(stellarHome(profile));
 for(const incomplete of [{propertyId:0},{starter:null},{starter:{state:'CLAIMED',role:'Other'}}]){
  const invalid={...profile,...incomplete};
  assert.equal(stellarHome(invalid),null);
  await assert.rejects(stellarCommand(null,invalid,player,{action,args}),/starter pack/);
 }
 const forbidden=role==='Chef'?'StartCraft':'SetCafeOpen';
 await assert.rejects(stellarCommand(null,profile,player,{action:forbidden}),/Profession required/);

 const adapter=stellarVillageAdapter(async()=>({
  account:()=>actor,resume:async expected=>{assert.equal(expected,actor);return actor;},pending:()=>pending,
  read:async op=>{
   if(op==='recipe_terms')return {seconds:60,inputs:[{item:role==='Chef'?'wheat':'wood',quantity:1}]};
   if(op==='tool_equipped')return {};
   assert.equal(op,'player');reads++;return {value:player,ledger:10+reads};
  },
  submit:async(op,params,options)=>{
   assert.equal(op,operation);assert.deepEqual(params,values);
   assert.equal(encodeCommand(sdk,actor,op,params).method,'execute');
   assert.equal(options.maxFeeStroops,50000000n);
   assert.ok(await options.confirm({feeStroops:200n}));requests++;
   return pending={hash:'a'.repeat(64),operation};
  },
  receipt:async()=>{if(!checks++)return {...pending,status:'pending'};const row=pending;pending=null;return {...row,status:'SUCCESS',ledger:12};}
 }),async(label,fee)=>{assert.ok(label);assert.equal(fee.feeStroops,200n);approved++;return true;});
 const farm=['Farmer','Rancher'].includes(role);
 const session=farm?createWorldSceneSession(adapter.wallet):createVillageSession(adapter.wallet,null,{estate:role.toLowerCase()});
 await session.resume();
 const submit=cmd=>farm?session.submitCommand(cmd):session.submit(cmd);
 await assert.rejects(submit({action:'Unknown',args:[]}));
 await submit({action,args});
 assert.equal(session.state().pending.state,'hash');
 await assert.rejects(submit({action,args}));
 assert.equal((await session.check()).status,'pending');
 assert.equal(reads,1);
 assert.equal((await session.check()).status,'confirmed');
 assert.equal(reads,2);assert.equal(requests,1);assert.equal(approved,1);
 assert.equal(session.state().pending,null);
 console.log('PASS',role,action,'->',operation,'SDK encoding, approval, pending, confirmation, refresh (simulated)');
}

// Adapter reads and preflight must agree with the selected account and ledger state.
const {stellarServices}=await import('../../../app/chain/stellar-services.mjs');
const {reviewStellarAction}=await import('../../../app/chain/stellar-review.mjs');
const state={
 weather:[['HeavyRain'],1234n],field_environment:{moisture:40,fertility:70,pests:false,disease:true},
 daily_request:{day:15n,price:4,item:'wheat',registered:false,traded:true,completed:2},
 daily_entry:{claimed:false},leaderboard:[{player_id:8,owner:actor,points:3}],
 referral:{id:8,invited:1},referral_history:{children:[{id:9,qualified_at:0n}]},
 wardrobe:{items:{11:'strawHat'},equipped:{1:11}}
};
let owner=actor;
const wallet={account:()=>owner,pending:()=>null,read:async(op,args)=>{
 if(op==='leaderboard')assert.deepEqual(args,['WeeklyEarnings',2n,0,10]);
 assert.ok(Object.hasOwn(state,op),op);return state[op];
}};
const services=stellarServices(wallet,actor);
assert.deepEqual(await services.weather(),{kind:'heavyRain',until:1234});
assert.equal((await services.field({slot:0,ready:35})).disease,true);
assert.equal((await services.ranking('Weekly Earnings')).rows[0].points,3);
assert.equal((await services.referral()).rows[0].status,'Registered');
assert.equal((await services.wardrobe(1)).wardrobe.items[0].equipped,true);
const player={username:'Test',role:['Selected',['Farmer']],starter:['Claimed'],property_nft:1,inventory:{wheat:1},land_nfts:{1:8},tool_nfts:{hoe:13},tool_charges:{hoe:4}};
const profile=villageProfile(actor,player);
assert.equal(profile.equipmentItems[0].uses,4);
assert.equal(profile.landPortfolio.assets[0].id,8);
for(const [action,args,op,params] of [
 ['SprayCrop',['land',1],'field_action',[1,'Spray','wheat']],
 ['TreatCrop',['land',0],'crop_action',['Treat','wheat']],
 ['CompleteDaily',[15,'wheat'],'complete_daily',[15n,'wheat']],
 ['ClaimDaily',[14],'claim_daily',[14n]],
 ['EquipCosmetic',[11],'equip_cosmetic',[11]],['ResetWardrobe',[],'reset_wardrobe',[]],
 ['ListProperty',[8,70,600],'list_nft',[8,70,600n]],
 ['CreateBarter',['wheat','milk',1,1,600],'create_barter',['wheat','milk',1,1,600n]]
]){
 const result=await stellarCommand(wallet,profile,player,{action,args});
 assert.deepEqual(result,[op,params]);
 assert.equal(encodeCommand(sdk,actor,...result).method,'execute');
 if(op.endsWith('_daily'))await reviewStellarAction(wallet,player,action,...result);
}
state.daily_entry.claimed=true;
await assert.rejects(reviewStellarAction(wallet,player,'Claim','claim_daily',[14n]),/unavailable/);
owner=null;
await assert.rejects(services.referral(),/wallet/);
const ranch=villageProfile(actor,{...player,role:['Selected',['Rancher']],breeding:{cow:{mother:1,father:2,ready:30n}},
 animal_nfts:{0:2},animals:{0:{kind:'cow',mature_at:1n,growth_feeds:2}}}).ranch;
assert.equal(ranch.cow.breeding.ready,30);
assert.equal(ranch.cow.capacity,12);
assert.equal(ranch.cow.animals[0].growth.stage,'juvenile');
console.log('PASS Stellar services, SDK command encoding, stale claims and account isolation (simulated)');
owner=actor;
assert.deepEqual(await stellarCommand(wallet,profile,player,{action:'WaterBatch',args:[3]}),['field_batch',[3,'Water','wheat']]);
await assert.rejects(stellarCommand(wallet,profile,player,{action:'WaterBatch',args:[15]}),/one to three/);
await assert.rejects(stellarCommand(wallet,profile,player,{action:'ServeCafeNPC',args:['bread',1]}),/queued Cafe ticket/);
const recipient=sdk.Keypair.random().publicKey();
const transfer=await stellarCommand(wallet,profile,player,{action:'TransferAsset',args:[8,recipient]});
const call=encodeCommand(sdk,actor,...transfer);
assert.equal(call.method,'transfer');
assert.deepEqual(call.parameters.map(v=>sdk.scValToNative(v)),[actor,recipient,8]);
assert.throws(()=>encodeCommand(sdk,actor,'transfer',[actor,8]));
Object.assign(state,{asset:{transferable:true,kind:'land'},owner_of:actor,nft_listing:{price:0,grow_price:0n}});
assert.match((await reviewStellarAction(wallet,player,'',...transfer)).label,/without payment/);
state.nft_listing.grow_price=1n;
await assert.rejects(reviewStellarAction(wallet,player,'',...transfer),/unavailable/);
assert.equal(encodeRead(sdk,'rank_wins',[actor,'Wealth']).method,'wins');
assert.equal(encodeRead(sdk,'daily_allocation',[8]).parameters[0].type,'scvU64');
wallet.marketPage=async()=>({next:5,records:[{give_qty:3,want_qty:2,status:['Open'],deadline:42n}]});
assert.equal((await services.barters()).rows[0].giveQty,3);
wallet.marketPage=async()=>{owner=recipient;return {records:[]};};
await assert.rejects(services.barters(5),/wallet/);
