import {readRanchListings} from "./stellar-ranch-listings.mjs";
import {stellarServices} from "./stellar-services.mjs";
import {reviewStellarAction} from "./stellar-review.mjs";
import {gameplayProfile,stellarCommand,confirmStellar,maxFeeStroops} from "./stellar-gameplay.mjs";
import {createChatBlocks} from "../village/chat-blocks.mjs";
import {selectedChatMessage} from "../village/chat-selection.mjs";
import {createStellarPresence} from "./stellar-presence.mjs";
import {findEstateVisitStellar,readEstateSceneStellar,readOwnVisitPermissionStellar} from "./estate-visit-stellar.mjs";

export const stellarVillage="./village.html?realm=v013&network=stellar";
export const stellarAccount="./?network=stellar#account-setup";
export const stellarRetry="./?network=stellar&entry=retry#account-setup";
const hint="growhaven:stellar:connected";
export function rememberStellarAccount(account){
 try{if(account)sessionStorage.setItem(hint,account);else sessionStorage.removeItem(hint);}catch{/* optional resume */}
}
export async function resumeStellarAccount(wallet){
 const expected=sessionStorage.getItem(hint);
 if(!expected)throw Error("Connect your wallet");
 return wallet.resume(expected);
}

export function villageProfile(account,player){
 if(!player||typeof player.username!=="string"||!Array.isArray(player.role)||!Array.isArray(player.starter))throw Error("Create your character first");
 const role=player.role[0]==="Selected"?player.role[1]?.[0]:null;
 const claimed=player.starter[0]==="Claimed"&&["Farmer","Rancher","Chef","Craftsman"].includes(role);
 return {account,character:{owner:account,username:player.username,gender:player.gender?.[0]==="Female"?"female":"male"},
  propertyId:player.property_nft,...gameplayProfile(player,role,claimed),
  starter:claimed?{state:"CLAIMED",role}:null};
}

// Use the existing village session. Never send an Onyx command to Soroban.
export function stellarVillageAdapter(load=async()=>{
 const {createStellarBrowserWallet}=await import("../assets/stellar-wallet.mjs");
 return createStellarBrowserWallet();
},confirm=confirmStellar){
 let wallet,current,player;
 const cafeCaps=new Map();
 function services(){
  if(!current||wallet.account()!==current.account)throw Error("Connect your wallet");
  return stellarServices(wallet,current.account);
 }
 async function read({account},before){
  current=null;
  if(wallet.account()!==account||wallet.pending())throw Error("Check your wallet");
  const response=await wallet.read("player",[account],{withLedger:true});
  const height=response?.ledger;
  player=height?response.value:response;
  try{player={...player,tool_equipped:await wallet.read("tool_equipped",[account])};}catch{/* Older World deployments omit the getter; tools stay usable. */}
  if(wallet.account()!==account)throw Error("Wallet account changed");
  current=villageProfile(account,player);
  if(current.ranch)await readRanchListings(wallet,current);
  if(height)current.height=height;
  if(typeof wallet.marketPage==="function"&&globalThis.location?.pathname.endsWith("/village.html")&&!new URLSearchParams(location.search).has("estate")){
   try{
    const daily=await services().daily(player);
    if(daily){
     current.daily=daily;
     if(daily.day>1)current.previousDaily=await services().entry(daily.day-1);
    }
   }catch{/* Failed reads never unlock reward claims. */}
   try{
    const orders=await wallet.marketPage("order",before);
    current.orders=orders.records.map(o=>({...o,seller:o.seller?.[1]??null,status:o.status[0].toUpperCase(),deadline:Number(o.deadline)}));
    current.nextOrder=orders.next;
   }catch{current.orderError="Requests unavailable";}
   try{
    current.barters=await services().barters();
   }catch{current.barterError="Barters unavailable";}
  }
  if(current.estateServices){
   // Recipe caps are constant on the pinned Rules deployment.
   for(const row of current.estateServices.menu){
    try{
     if(!cafeCaps.has(row.item)){
      const cap=await wallet.read("cafe_price_cap",[row.item]);
      if(Number.isSafeInteger(cap)&&cap>0)cafeCaps.set(row.item,cap);
     }
     row.cap=cafeCaps.get(row.item)??null;
    }catch{/* Leave invitations locked without a verified cap. */}
   }
   try{
    const seats=await wallet.read("cafe_seats",[account]);
    if(Number.isInteger(seats)&&seats>=0&&seats<=12)current.estateServices.queue.capacity=seats;
   }catch{/* Queue stays locked without verified capacity. */}
  }
  if(wallet.account()!==account||wallet.pending()){current=null;throw Error("Check your wallet");}
  return current;
 }
 const recovery=()=>{
  const pending=wallet?.pending();
  return pending?{...pending,state:"hash"}:null;
 };
 async function resume(){
  if(!sessionStorage.getItem(hint))throw Error("Connect your wallet");
  wallet??=await load();
  const account=await resumeStellarAccount(wallet);
  if(wallet.pending())throw Error("Check your pending transaction first");
  return {account,realm:"stellar",chainId:"stellar-testnet"};
 }
 const unavailable=async()=>{throw Error("Open your wallet from the main menu to continue.");};
 async function visitWallet(){
  wallet??=await load();
  if(!wallet.account()){
   try{await resumeStellarAccount(wallet);}
   catch{throw Error("Connect your own wallet first");}
  }
  if(!wallet.account())throw Error("Connect your own wallet first");
  return wallet;
 }
 return {
  services,
  presence:options=>stellarVillagePresence(options,visitWallet),
  findVisit:async({account,search})=>findEstateVisitStellar({account,search,wallet:await visitWallet()}),
  readVisitScene:async({account,owner})=>readEstateSceneStellar({account,owner,wallet:await visitWallet()}),
  readVisitPermission:async scope=>readOwnVisitPermissionStellar(scope,await visitWallet()),
  reader:{async village(){
   const {readPublicOrders}=await import("../assets/stellar-wallet.mjs");
   const page=await readPublicOrders();
   return {height:page.ledger,orderCount:page.records.length,orders:page.records.map(record=>({
    ...record,deadline:Number(record.deadline),status:record.status[0]
   }))};
  }},
  wallet:{resume,barters:before=>services().barters(before),weather:async()=>services().weather(),field:async index=>services().field(current.business.land[index]),wardrobe:account=>{
   if(current?.account!==account)throw Error("Refresh your profile");
   return services().wardrobe(player.character_nft);
  },connect:async()=>{location.assign(stellarAccount);return unavailable();},
   recovery,read,profile:read,stellarSession:()=>wallet?.stellarSession?.()??null,
   async submit({account},command){
    if(!current||current.account!==account||wallet.account()!==account||recovery())throw Error("Refresh your wallet first");
    const [operation,args,label]=await stellarCommand(wallet,current,player,command);
    const reviewed=await reviewStellarAction(wallet,player,label??command.action+" "+args.join(" "),operation,args);
    if(wallet.account()!==account||current?.account!==account||recovery())throw Error("Refresh your wallet first");
    if(["npc_buy","npc_sell"].includes(operation)&&command.expectedPrice!=null&&
       Number(command.expectedPrice)!==reviewed.args[2])throw Error("NPC price changed");
    const result=await wallet.submit(operation,reviewed.args,{maxFeeStroops,confirm:fee=>confirm(reviewed.label,fee)});
    return {...result,state:"hash"};
   },
   async receipt({account},hash){
    if(wallet.account()!==account||recovery()?.hash!==hash)throw Error("Check the pending request");
    const result=await wallet.receipt();
    return {...result,height:result.ledger,status:result.status==="SUCCESS"?"confirmed":result.status==="pending"?"pending":"failed"};
   }}
 };
}

function stellarVillagePresence({onVisitors,onStatus},getWallet){
 const blocks=createChatBlocks("stellar");
 let latest=[],verified=false,chatEnabled=false;
 const publish=()=>onVisitors(latest.map(v=>blocks.blocked(v)?{...v,chat:undefined,chatBlocked:true}:v));
 const room=createStellarPresence({
  role:"Village",onStatus,
  onChatState:state=>{verified=state.verified;chatEnabled=state.enabled;},
  onVisitors:list=>{latest=list.map(v=>({...v,x:v.x*31/19}));publish();}
 });
 async function signChat(wallet,fields){
  for(let attempt=0;attempt<8;attempt++){
   try{return await wallet.signChat(fields);}
   catch(error){
    if(attempt===7||!/in progress/i.test(error?.message??""))throw error;
    await new Promise(resolve=>setTimeout(resolve,150));
   }
  }
 }
 return {...room,
  tick:(x,z,now)=>room.tick({x:x*19/11,z:z*31/11},now),
  chatPeers:()=>latest.filter(v=>v.chat&&!blocks.blocked(v)),
  blockChat(id,key){
   const peer=selectedChatMessage(latest,key);
   if(!peer||peer.id!==id||!blocks.block(peer))return false;
   publish();return true;
  },
  clearChatBlocks(){blocks.clear();publish();},
  reportChat(key,reason){
   const peer=selectedChatMessage(latest,key);
   if(!peer)throw Error("Message expired");
   return room.report(peer.id,peer.chat[0],reason);
  },
  needsVerification:()=>!verified,
  chatEnabled:()=>chatEnabled,
  async verify(){
   const wallet=await getWallet();
   if(!wallet?.account()||wallet.pending()||typeof wallet.signChat!=="function")throw Error("Connect your wallet first");
   if(!chatEnabled){
    for(let attempt=0;attempt<20&&!chatEnabled;attempt++)await new Promise(resolve=>setTimeout(resolve,100));
    if(!chatEnabled)throw Error("Chat verification unavailable");
   }
   await room.verifyChat(wallet.account(),fields=>signChat(wallet,fields));
  }
 };
}
