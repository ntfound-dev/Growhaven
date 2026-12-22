import {lastKnownState} from "./last-known-state.mjs";
import {createWorldWallet} from "./world-wallet.mjs";
import {WORLD_FULL_REALM,WORLD_V013_REALM,isFullWorldRealm} from "./gno-rpc.mjs";
import {WORLD_V015_REALM} from "./onboarding-v015.mjs";
import {estateCanProduce} from "../world/profession-estates.mjs";
import {landOffer} from "../professions/farmer/land-market.mjs";
import {npcQuotaError} from "./npc-market.mjs";
import {assertNpcPrice} from "./coin-catalog-v013.mjs";
import {conversionCommand} from "./coin-conversion.mjs";

// Read/UI compatibility only; candidate signing remains in its dedicated adapter.
export const fullScene=realm=>isFullWorldRealm(realm)||realm===WORLD_V015_REALM;
export const pricedScene=realm=>realm===WORLD_V013_REALM||realm===WORLD_V015_REALM;

export function createVillageSession(api=createWorldWallet(),barterReader=null,{estate=null}={}){
 let scope=null,data=null,displayData=null,busy=false,lastCommand=null,conversion=null,land=null,appearance=null;
 const cache=lastKnownState();let lastKnownProfile=null;
 const identityScope=()=>scope??api.identityScope?.()??null;
 const restore=()=>{const s=identityScope();if(s){lastKnownProfile=cache.read(s,"profile")?.value??null;appearance=cache.read(s,"character")?.value??lastKnownProfile?.character??null;}};
 const pending=()=>scope?api.recovery(scope):null;
 const identityAccount=()=>scope?.account??(api.walletIdentity?.().state==="connected"?api.walletIdentity().account:null);
 const character=()=>{const account=identityAccount();return data?.character?.owner===account?data.character:displayData?.character?.owner===account?displayData.character:appearance?.owner===account?appearance:null;};
 async function readAppearance(){const account=identityAccount();if(!account){appearance=null;return;}if(appearance?.owner!==account)appearance=null;if(typeof barterReader?.character!=="function"||data?.character?.owner===account)return;try{const next=await barterReader.character(account);if(identityAccount()===account){if(next?.owner===account){appearance=next;const s=identityScope();if(s)cache.save(s,"character",next);}else if(next===null&&!data?.character){appearance=null;lastKnownProfile=null;const s=identityScope();if(s){cache.clear(s,"character");cache.clear(s,"profile");}}}}catch{/* An unavailable profile is not a different gender. */}}
 async function open(mode){
  const previousScope=identityScope(),previousAppearance=character();
  data=null;displayData=null;conversion=null;land=null;scope=null;appearance=null;lastKnownProfile=null;
  try{scope=await api[mode]();}
  catch(e){
   restore();
   const current=identityScope(),account=identityAccount();
   const sameScope=current&&previousScope&&current.account===previousScope.account&&current.realm===previousScope.realm&&current.chainId===previousScope.chainId;
   // Older injected adapters expose account identity only. The production
   // adapter always supplies the complete scope before restoring a profile.
   if(!appearance&&previousAppearance?.owner===account&&(sameScope||typeof api.identityScope!=="function"))appearance=previousAppearance;
   if(!character())await readAppearance();
   throw e;
  }
  restore();const identity=readAppearance();try{if(!pending())await load();}finally{await identity;}
 }
 const state=()=>({scope,appearanceScope:identityScope(),data,displayData,busy,conversion,land,character:character(),lastKnownProfile,stale:!data&&!!character(),pending:pending(),...(api.walletIdentity?{walletIdentity:api.walletIdentity()}:{}),gameplay:api.sessionStatus?.()??{available:false}});
 async function task(fn){if(busy)throw Error("Another request is in progress");busy=true;try{return await fn();}finally{busy=false;}}
 async function preview(){
  if(!scope||!pending())return;
  const current=scope;
  const read=typeof api.readVillage==="function"&&barterReader?api.readVillage(current):api.read(current);
  const [next,extra]=await Promise.all([read,barterReader?barterReader.barters().then(barters=>({barters}),()=>({barterError:"Unavailable"})):Promise.resolve({})]);
  if(scope===current&&pending())displayData={...next,...extra};
 }
 async function load(orderBefore,assetBefore,{reuseBoard=false,minHeight=0}={}){
  data=null;conversion=null;land=null;if(!scope||pending())throw Error("Resolve the wallet request first");
  const current=scope,previous=reuseBoard&&displayData?displayData:null;
  const read=typeof api.readVillage==="function"&&barterReader?api.readVillage(current,orderBefore,assetBefore,previous):api.read(current,orderBefore,assetBefore);
  const barter=barterReader?(previous?Promise.resolve({barters:previous.barters,barterError:previous.barterError}):barterReader.barters().then(barters=>({barters}),e=>({barterError:e.message}))):Promise.resolve({});
  const [next,extra]=await Promise.all([read,barter]);
  // V015 requires a verified block height. Preserve the legacy adapter contract,
  // which may omit height, but never accept a known stale block on any realm.
  if(minHeight&&(Number.isSafeInteger(next.height)?next.height<minHeight:current.realm===WORLD_V015_REALM))throw Error("Bag sync is waiting for the confirmed block");
  data={...next,...extra};displayData=data;if(next.character?.owner===current.account){appearance=next.character;cache.save(current,"character",next.character);}else if(next.character===null){appearance=null;lastKnownProfile=null;cache.clear(current,"character");cache.clear(current,"profile");}const {account,height,snapshot,inventory,character:verifiedCharacter,starter,profession,propertyId,business,needs}=next;const profile={account,height,snapshot,inventory,character:verifiedCharacter,starter,profession,propertyId,needs,business:business?{stock:business.stock,used:business.used,capacity:business.capacity}:null};if(cache.save(current,"profile",profile))lastKnownProfile=profile;return data;
 }
 return {state,...(api.wardrobe?{wardrobe:api.wardrobe}:{}),...(api.stellarSession?{stellarSession:api.stellarSession}:{}),
  gameplayAdmin:(enable,confirmed,minutes)=>task(async()=>{if(!fullScene(scope?.realm)||pending()||!data?.inventory?.claimed||confirmed!==true)throw Error("Gameplay session unavailable");await (enable?api.enableGameplay(scope,true,minutes):api.endGameplay(scope,true));}),
  connect:()=>task(()=>open("connect")),
  resume:()=>task(()=>open("resume")),
  refresh:(o,a)=>task(async()=>{try{await load(o,a);}finally{await readAppearance();}}),
  readLand:()=>task(async()=>{land=null;if(!fullScene(scope?.realm)||!data?.inventory.claimed||pending()||!barterReader?.landProfile)throw Error("Land shop unavailable");land=landOffer(await barterReader.landProfile(scope.account));return land;}),
  readConversion:()=>task(async()=>{conversion=null;if(scope?.realm!==WORLD_FULL_REALM||!data?.inventory.claimed||pending()||!barterReader?.conversion)throw Error("Conversion unavailable");conversion=await barterReader.conversion(scope.account);return conversion;}),
  olderBarters:()=>task(async()=>{const reader=barterReader??api;if(!reader?.barters||!data?.barters?.next||pending())throw Error("No older offers");data={...data,barters:await reader.barters(data.barters.next)};displayData=data;}),
  submit:(command)=>task(async()=>{if(!data?.inventory.claimed||pending())throw Error("Claim and refresh your World farm first");if(estate&&!estateCanProduce(data,estate))throw Error("Claim your profession property NFT before working here.");if(fullScene(scope?.realm)&&["BuySupply","SellProduce"].includes(command.action)){
   const buying=command.action==="BuySupply",quantity=command.args?.[1];
   // Re-read before asking the wallet, including trades from other tabs.
   let quota=null;try{quota=await barterReader?.npcQuota(scope.account);}catch{/* Fail closed, never invent quota. */}
   data={...data,npcQuota:quota};displayData=data;
   const error=npcQuotaError(quota,buying,quantity);if(error)throw Error(error);
   if(pricedScene(scope.realm)){if(typeof barterReader?.npcQuote!=="function")throw Error("NPC quote unavailable");const item=command.args[0];assertNpcPrice(item,buying,await barterReader.npcQuote(item),command.expectedPrice);}
  }if(command.action==="ConvertCoin"){
   if(scope?.realm!==WORLD_FULL_REALM||!barterReader?.conversion)throw Error("Conversion unavailable");
   conversion=await barterReader.conversion(scope.account);const fresh=conversionCommand(conversion);
   if(!fresh||JSON.stringify(fresh.args)!==JSON.stringify(command.args))throw Error("Conversion quote changed or unavailable. Refresh quote.");
  }if(command.action==="ExpandLand"&&scope.realm!=="stellar"){
   if(!fullScene(scope?.realm)||!barterReader?.landProfile)throw Error("Land shop unavailable");
   land=landOffer(await barterReader.landProfile(scope.account));
   if(!land?.enabled||land.cost!==command.expectedCost||land.owned!==command.expectedOwned)throw Error("Land offer changed. Review the current price and capacity.");
  }lastCommand=command.action;try{return await api.submit(scope,command);}finally{if(pending())data=null;}}),
  check:()=>task(async()=>{const p=pending();if(p?.state!=="hash")throw Error("No pending hash");const receipt=await api.receipt(scope,p.hash);if(receipt.status!=="pending"){const reuseBoard=["BuySupply","SellProduce","Recover","ConvertCoin","ExpandLand"].includes(lastCommand);lastCommand=null;try{await load(undefined,undefined,{reuseBoard,minHeight:receipt.height??0});}catch{return {...receipt,refreshFailed:true};}}return receipt;}),
  preview:()=>task(preview),
  recover:()=>task(async()=>{if(!scope||pending()?.state!=="request"||typeof api.recoverRequest!=="function")return false;return api.recoverRequest(scope);}),
  review:()=>task(async()=>{await api.acknowledgeUnknown(scope);await load();})
 };
}
