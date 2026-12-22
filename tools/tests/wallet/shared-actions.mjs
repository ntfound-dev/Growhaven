import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {encodeCommand} from '../../../packages/wallet/stellar/codec.mjs';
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
