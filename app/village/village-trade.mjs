import {ranchEstateOffers} from "../chain/ranch-estate-v013.mjs";
import {mountAutoSignPresentation} from "../ui/auto-sign-ui.mjs";
import {renderEstateProduction} from "../world/estate-production-ui.mjs";
import {createProfessionEquipmentReader,canReadEquipment} from "../chain/profession-equipment.mjs";
import {usableEquipment} from "../world/profession-tool-scene.mjs";
import {estateCanProduce} from "../world/profession-estates.mjs";
import {WORKSHOP_RECIPES,workshopStationId,workshopCanCraft} from "../professions/craftsman/workshop-scene.mjs?v=workshop50";
import {renderWarehouse} from "../ui/warehouse-ui.mjs";
import {createWorldWallet} from "../chain/world-wallet.mjs";
import {landOffer} from "../professions/farmer/land-market.mjs";
import {goods,fullGoods,fullSupplies,orderAction,barterAction} from "../chain/economy-contract.mjs";
import {validAddress,WORLD_FULL_REALM,WORLD_V012_REALM,WORLD_V013_REALM,isFullWorldRealm} from "../chain/gno-rpc.mjs";
import {WORLD_V015_REALM} from "../chain/onboarding-v015.mjs";
// Read/UI compatibility only; candidate signing remains in its dedicated adapter.
const fullScene=realm=>isFullWorldRealm(realm)||realm===WORLD_V015_REALM;
const pricedScene=realm=>realm===WORLD_V013_REALM||realm===WORLD_V015_REALM;
import {npcQuotaLeft,npcTradeMax,npcQuotaError} from "../chain/npc-market.mjs";
import {v013NpcBuy,v013NpcSell,assertNpcPrice} from "../chain/coin-catalog-v013.mjs";
import {conversionCommand,formatGrow} from "../chain/coin-conversion.mjs";
import {renderMarketBalance,renderMarketQuota,renderConversionSummary} from "./village-market-ui.mjs";
export const marketTabs=(station,v012=false)=>station==="quests"?[["orders","Requests"],["barter","Barter"]]:[["buy","Buy"],["sell","Sell"],...(!v012?[["convert","Convert"]]:[])];
import {marketArt,marketCategory} from "../market/market-art.mjs";
import {mountTradeBoard} from "./trade-board.mjs";
import {mountCoinServices} from "../market/coin-services-v013-ui.mjs";
// The live World contract is authoritative; all displayed permissions are hints.
export function stationCommands(id,record,inventory,account,now){
 if(!inventory?.claimed)return [];
 if(id==="quests"||id==="market"){const action=orderAction(record,inventory,account,now);return action?[{action,args:[record.id]}]:[];}
 if(id==="assets"&&record?.kind==="hen"&&record.owner===account){
  if(record.ready===0)return [...(inventory.corn>0?[{action:"FeedHen",args:[record.id]}]:[]),{action:"TransferAsset",args:[record.id]}];
  if(record.ready<=now)return [{action:"CollectHen",args:[record.id]}];
 }
 return [];
}
export function createVillageSession(api=createWorldWallet(),barterReader=null,{estate=null}={}){
 let scope=null,data=null,displayData=null,busy=false,lastCommand=null,conversion=null,land=null;
 const pending=()=>scope?api.recovery(scope):null;
 const state=()=>({scope,data,displayData,busy,conversion,land,pending:pending(),gameplay:api.sessionStatus?.()??{available:false}});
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
  data={...next,...extra};displayData=data;return data;
 }
 return {state,
  gameplayAdmin:(enable,confirmed)=>task(async()=>{if(!fullScene(scope?.realm)||pending()||!data?.inventory?.claimed||confirmed!==true)throw Error("Gameplay session unavailable");await (enable?api.enableGameplay(scope,true):api.endGameplay(scope,true));}),
  connect:()=>task(async()=>{data=null;displayData=null;conversion=null;land=null;scope=null;scope=await api.connect();if(!pending())await load();}),
  resume:()=>task(async()=>{data=null;displayData=null;conversion=null;land=null;scope=null;scope=await api.resume();if(!pending())await load();}),
  refresh:(o,a)=>task(()=>load(o,a)),
  readLand:()=>task(async()=>{land=null;if(!fullScene(scope?.realm)||!data?.inventory.claimed||pending()||!barterReader?.landProfile)throw Error("Land shop unavailable");land=landOffer(await barterReader.landProfile(scope.account));return land;}),
  readConversion:()=>task(async()=>{conversion=null;if(scope?.realm!==WORLD_FULL_REALM||!data?.inventory.claimed||pending()||!barterReader?.conversion)throw Error("Conversion unavailable");conversion=await barterReader.conversion(scope.account);return conversion;}),
  olderBarters:()=>task(async()=>{if(!barterReader||!data?.barters?.next||pending())throw Error("No older offers");data={...data,barters:await barterReader.barters(data.barters.next)};displayData=data;}),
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
  }if(command.action==="ExpandLand"){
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
const labels={AcceptOrder:"Accept",DeliverOrder:"Deliver",CancelOrder:"Cancel & refund",ExpireOrder:"Expire & refund",FeedHen:"Feed hen",CollectHen:"Collect eggs",TransferAsset:"Transfer idle hen",BuyHen:"Buy hen · 12 Coin"};
// User-facing copy for the locked wallet state; signing still requires Adena.
export function isWalletLocked(value){
 const raw=String(value?.message??value??"");
 return value?.walletType==="WALLET_LOCKED"||value?.code===2000||/\bWALLET_LOCKED\b|Adena is Locked|Unlock Adena|\[\s*(?:[A-Z0-9_]+\s*\/\s*)?2000\s*\]|^\s*2000\s*$/i.test(raw);
}
export function workshopWalletMessage(value){const raw=String(value?.message??value??"");return isWalletLocked(value)?{locked:true,text:"Open Adena and unlock your wallet, then reconnect."}:{locked:false,text:raw};}
export function questWalletMessage(value){
 const raw=String(value?.message??value??"");
 return isWalletLocked(value)?{locked:true,title:"Your wallet is locked",text:"Unlock Adena to see village requests."}:{locked:false,text:raw.replace(/\s*\[[A-Z0-9_]+\s*\/\s*(?:\d+|unknown)\]/gi,"").trim()};
}
// UI-only error copy. Never treats an uncertain approval as failed or safe to resend.
function sessionFeedback(error){
 const raw=String(error?.message??error??"");
 if(isWalletLocked(error))return "Unlock Adena, then check your session before trying again.";
 if(/InsufficientFee|fee rejected|network fee/i.test(raw))return "Adena rejected or could not verify the fee. Check the original request and network fee before trying again.";
 if(/wallet account changed|original Adena account/i.test(raw))return "Your wallet account changed. Return to the original Adena account and check the session.";
 if(/wrong or unsynced|connect Adena to Onyx/i.test(raw))return "Check that Adena is connected to Onyx and the network is synced.";
 return "Session request needs checking. Open Adena Activity and Manage Sessions before trying again. Do not resend an unresolved request.";
}
export function mountVillageTrade({doc=document,session=createVillageSession(),full=false,v012=false,isAtRoom=()=>false,onChange=()=>{},onSettled=()=>{},onConfirmed=()=>{},atWorkshopStation=()=>null,atOutdoorProduction=()=>null,outdoorProduction=()=>[]}={}){
 const el=id=>doc.getElementById(id),root=el("village-trade"),body=el("village-trade-body");
 let landView=false,collectionView=false,selectedAnimal="hen",selected=null,working=false,phase="",recoveryTimer=null,marketView="buy",marketItem=null,quantity=1,category="seeds",cafeTab="food",chefSlot=0,chefChoice=null,workshopTab="craft",workshopStation=null,workshopSlot=0,workshopChoice=null;
 const boardUI={orders:{compose:false,filter:"active",draft:null,pick:null},barter:{compose:false,filter:"active",draft:null,pick:null}};
 let walletMessage="Connect Adena to act here.",sessionMessage="";
 const msg=value=>{
  const raw=String(value?.message??value??"");
  walletMessage=isWalletLocked(value)&&!isWalletLocked(raw)?"WALLET_LOCKED: "+raw:raw;
  if(isWalletLocked(value)||/\[[A-Z0-9_]+\s*\/\s*(?:\d+|unknown)\]/i.test(raw))console.warn("[Growhaven] Adena:",raw);
  el("village-wallet-status").textContent=v012&&selected?.id==="quests"?questWalletMessage(walletMessage).text:walletMessage;
 };
 function setPhase(next,message){phase=next;msg(message);render();}
 function button(title,fn,disabled=false){const b=doc.createElement("button");b.type="button";b.textContent=title;b.disabled=disabled;b.onclick=fn;return b;}
 function section(title){const div=doc.createElement("section"),h=doc.createElement("h3");h.textContent=title;div.append(h);body.append(div);return div;}
 function line(parent,text){const p=doc.createElement("p");p.textContent=text;parent.append(p);}
 function field(parent,label,values,min,max,initial){const l=doc.createElement("label");l.textContent=label;const input=doc.createElement(values?"select":"input");if(values)for(const v of values){const o=doc.createElement("option");o.value=v;o.textContent=fullGoods.includes(v)||fullSupplies.includes(v)?itemName(v):v;input.append(o);}else{input.type="number";input.min=min;input.max=max;input.step=1;input.value=initial;input.required=true;}l.append(input);parent.append(l);return input;}
 function form(parent,fields,action,make,locked,title){const f=doc.createElement("form"),inputs=fields.map(x=>field(f,...x));const b=doc.createElement("button");b.type="submit";b.textContent=title;b.disabled=locked;f.append(b);f.onsubmit=e=>{e.preventDefault();try{void submit({action,args:make(inputs.map(x=>x.type==="number"?Number(x.value):x.value))});}catch(e){msg(e.message);}};parent.append(f);}
 async function task(fn,reportSession=false){if(working)return;if(reportSession)sessionMessage="";working=true;render();try{await fn();}catch(e){msg(e);if(reportSession)sessionMessage=sessionFeedback(e);}finally{
  const s=session.state();if(full&&landView&&selected?.id==="assets"&&s.data?.inventory.claimed&&!s.pending&&!s.land){try{await session.readLand();}catch{/* No write without an authoritative offer. */}}
  working=false;phase="";render();onChange();scheduleRecovery();
 }}
 function submit(command){return task(async()=>{setPhase("approve","Approve in Adena…");try{const r=await session.submit(command);setPhase("confirm","Confirming trade & updating your bag…");if(!full){msg("Pending · check before another transaction.");return;}let receipt=await session.check();for(let i=0;i<5&&receipt.status==="pending";i++){await new Promise(resolve=>setTimeout(resolve,1200));receipt=await session.check();}msg(receipt.status==="confirmed"?(receipt.refreshFailed?"Trade complete. Sync to refresh your bag.":"Trade complete. Bag updated."):receipt.status==="failed"?"Trade could not be completed.":"Still confirming. Check your transaction.");if(receipt.status==="confirmed"){onConfirmed(command);const kind=["CreateOrder","CreateWorkshopOrder"].includes(command.action)?"orders":command.action==="CreateBarter"?"barter":null;if(kind){boardUI[kind].compose=false;boardUI[kind].draft=null;boardUI[kind].pick=null;}}if(receipt.status!=="pending")onSettled();}catch(e){msg(session.state().pending?"Check your last trade in Adena before sending another.":e.message);}});}
 // Fixed prices are mirrored from the deployed World Full NPC contract.
 // All writes still use worldCall and wallet confirmation, never local balance mutation.
 const buyPrices={seed:4,vegetableSeed:5,cornSeed:7,corn:9,fertilizer:5,wheat:8,eggs:7,milk:8,vegetables:6,tomatoSeed:6,tomato:7,cabbageSeed:5,cabbage:10,carrotSeed:5,carrot:5,lettuceSeed:4,lettuce:7,bellPepperSeed:6,bellPepper:9,pumpkinSeed:8,pumpkin:13};
 const sellPrices={wheat:6,corn:7,eggs:5,milk:6,fertilizer:3,vegetables:4,wood:1,bread:15,breakfast:20,soup:17,tool:6,fence:4,parts:4,furniture:10,tomato:5,cabbage:8,carrot:3,lettuce:5,bellPepper:7,pumpkin:11};
 const itemName=item=>item==="seed"?"Wheat seeds":item.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,s=>s.toUpperCase()).replace(/ seed$/i," seeds");
 const stock=(inv,item)=>Number(inv[({seed:"seeds",cornSeed:"cornSeeds",vegetableSeed:"vegetableSeeds"})[item]??item]??0);
 const artFor=item=>{const img=doc.createElement("img");img.src=marketArt(item);img.alt="";img.width=72;img.height=66;img.decoding="async";img.className="market-art";return img;};
 function market(s,inv,locked){
  const d=s.data??s.displayData,nav=doc.createElement("nav");nav.className="market-tabs";nav.setAttribute("aria-label","Market activities");
  const tabs=marketTabs(selected.id,v012);if(selected.id==="market"&&pricedScene(s.scope?.realm))tabs.push(["services","Player services"]);
  for(const [id,title] of tabs){
   const b=button(title,()=>{marketView=id;marketItem=null;quantity=1;category=id==="buy"?"seeds":"all";render();if(id==="convert"&&!locked&&!v012)void task(()=>session.readConversion());});b.dataset.marketTab=id;b.setAttribute("aria-pressed",String(id===marketView));nav.append(b);
  }if(!(v012&&selected.id==="quests"))body.append(nav);
  if(!(v012&&selected.id==="quests"))body.append(renderMarketBalance(doc,inv,d.business,!!s.pending));
  if(marketView==="services"&&selected.id==="market"&&pricedScene(s.scope?.realm)){mountCoinServices({doc,container:body,scope:s.scope,inv,business:d.business,locked,submit:command=>void submit(command),canSubmit:()=>{const current=session.state();return selected?.id==="market"&&current.scope?.account===s.scope.account&&current.scope?.realm===s.scope.realm&&!working&&!current.busy&&!current.pending&&!!current.data?.inventory.claimed;}});return;}
  if(marketView==="convert"){
   const sec=section("Convert");sec.className="coin-conversion";const c=s.conversion,cmd=conversionCommand(c);
   sec.append(renderConversionSummary(doc,{state:c,coins:inv.coins,command:cmd,working,formatGrow}));
   const controls=doc.createElement("div");controls.className="conversion-controls";
   controls.append(button(cmd?"Convert to GROW":"Conversion unavailable",()=>{if(cmd)void submit(cmd);},locked||!cmd),button("Refresh quote",()=>void task(()=>session.readConversion()),locked));
   sec.append(controls);
   const note=doc.createElement("small");note.className="conversion-note";note.textContent="Seasonal testnet quotes only";sec.append(note);return;
  }
  if(marketView==="buy"||marketView==="sell"){
   const buying=marketView==="buy",v013=pricedScene(s.scope?.realm),prices=v013?(buying?v013NpcBuy:v013NpcSell):(buying?buyPrices:sellPrices),all=(v013?Object.keys(prices):buying?fullSupplies:fullGoods).filter(i=>prices[i]>0),items=buying?all:all.filter(i=>stock(inv,i)>0);
   const heading=doc.createElement("section");heading.className="market-shop";heading.setAttribute("aria-label",buying?"Shop supplies":"Sell harvest");body.append(heading);
   const quota=d.npcQuota,left=npcQuotaLeft(quota,buying);
   heading.append(renderMarketQuota(doc,{quota,left,buying}));
   if(!items.length){const empty=doc.createElement("div"),title=doc.createElement("strong");empty.className="market-empty";title.textContent="No goods to sell";empty.append(artFor("wheat"),title);line(empty,"Harvest crops or make goods to sell here.");heading.append(empty);return;}
   const filters=doc.createElement("nav");filters.className="market-categories";filters.setAttribute("aria-label","Goods categories");
   for(const [key,label] of [["all","All"],["seeds","Seeds"],["produce","Produce"],["supplies","Supplies"]]){if(key!=="all"&&!items.some(i=>marketCategory(i)===key))continue;const b=button(label,()=>{category=key;marketItem=null;quantity=1;render();});b.dataset.marketCategory=key;b.setAttribute("aria-pressed",String(category===key));filters.append(b);}heading.append(filters);
   const grid=doc.createElement("div");grid.className="market-items";
   for(const item of items.filter(i=>category==="all"||marketCategory(i)===category)){const tile=button("",()=>{marketItem=item;quantity=1;render();});tile.className="market-item";tile.dataset.marketItem=item;tile.setAttribute("aria-pressed",String(marketItem===item));const art=doc.createElement("span"),name=doc.createElement("strong"),price=doc.createElement("span"),owned=doc.createElement("small");art.className="market-item-art";art.append(artFor(item));name.textContent=itemName(item);price.className="market-price";price.textContent=prices[item]+" Coin";owned.className="market-owned";owned.textContent=stock(inv,item)+" owned";const info=doc.createElement("span");info.className="market-item-info";info.append(name,price,owned);tile.append(art,info);grid.append(tile);}heading.append(grid);
   if(marketItem&&items.includes(marketItem)){
    const item=marketItem,price=prices[item],max=npcTradeMax({quota,buying,price,stock:stock(inv,item),coins:inv.coins,capacity:d.business?.capacity,used:d.business?.used});
    quantity=max===0?0:Math.max(1,Math.min(quantity,max));const tray=doc.createElement("div");tray.className="market-checkout";const title=doc.createElement("strong");title.textContent=itemName(item);const detail=doc.createElement("div");detail.className="market-checkout-item";detail.append(artFor(item),title);tray.append(detail);
    const step=doc.createElement("div");step.className="market-step";const n=doc.createElement("strong");n.textContent=String(quantity);const minus=button("−",()=>{quantity--;render();},locked||quantity<=1),plus=button("+",()=>{quantity++;render();},locked||quantity>=max);minus.setAttribute("aria-label","Decrease quantity");plus.setAttribute("aria-label","Increase quantity");step.append(minus,n,plus);tray.append(step);
    tray.append(button(left===null?"Refresh allowance":left===0?"Daily limit reached":(buying?"Buy for ":"Sell for ")+price*quantity+" Coin",()=>void submit({action:buying?"BuySupply":"SellProduce",args:[item,quantity],...(v013?{expectedPrice:price}:{})}),locked||quantity<1||quantity>max));heading.insertBefore(tray,grid);
    if(!max&&left!==0)line(tray,left===null?"Refresh to check your limit.":buying?"Not enough Coin or bag space.":"No stock.");
   }
   return;
  }
  const kind=marketView,sec=doc.createElement("section");sec.className="market-board";body.append(sec);
  mountTradeBoard({doc,container:sec,kind,data:d,inv,account:s.scope.account,locked,ui:boardUI[kind],redraw:render,submit:command=>void submit(command),latest:()=>void task(()=>session.refresh()),older:()=>void task(()=>kind==="orders"?session.refresh(d.nextOrder):session.olderBarters())});
 }
 function scheduleRecovery(){
  if(recoveryTimer!==null)clearTimeout(recoveryTimer);recoveryTimer=null;
  const s=session.state(),p=s.pending;
  if(!full||working||s.busy||doc.hidden||!p||p.state==="request"&&!p.correlation)return;
  recoveryTimer=setTimeout(()=>{recoveryTimer=null;void task(async()=>{
   if(session.state().pending?.state==="request")await session.recover();
   if(session.state().pending?.state==="hash"){const receipt=await session.check();if(receipt.status!=="pending"){msg(receipt.status==="confirmed"?(receipt.refreshFailed?"Trade complete. Sync your bag.":"Trade complete. Bag updated."):"Transaction failed. No retry sent.");onSettled();}}
  });},2500);
 }
 function openRecovery(){if(session.state().pending&&!el("village-recovery-dialog").open)el("village-recovery-dialog").showModal();}
 const sessionPresentation=full?mountAutoSignPresentation(el("village-session-dialog"),el("village-session-consent")):null;
 function renderSession(s,locked,workingNow){
  const g=s.gameplay??{},enable=el("v012-session-enable"),end=el("v012-session-end"),consent=el("village-session-consent"),state=el("v012-session-state"),hint=el("village-session-hint"),notice=el("village-session-message");
  const {live,grant}=sessionPresentation.update(g);
  el("v012-session").hidden=!s.scope;
  const status=g.stage||(g.unresolved?"Review Adena session":live?"":g.address?"Inactive. Revoke the previous grant first.":"");
  if(state.textContent!==status)state.textContent=status;
  state.hidden=!status;state.dataset.state=g.unresolved?"review":workingNow?"waiting":"off";
  enable.hidden=grant;enable.disabled=locked||!g.available||grant||!!g.unresolved||!consent.checked;
  end.hidden=!grant;end.disabled=workingNow||!!s.pending||!g.address;end.classList.toggle("game-danger",!!g.active);
  consent.disabled=workingNow||!!s.pending||grant;hint.hidden=grant||consent.checked||!s.scope;
  const feedback=!live&&sessionMessage==="Gameplay session authorized."?"":sessionMessage;
  if(notice.textContent!==feedback)notice.textContent=feedback;
  notice.hidden=!feedback;
 }
 const estateEquipmentReaders={Chef:createProfessionEquipmentReader({role:"Chef"}),Craftsman:createProfessionEquipmentReader({role:"Craftsman"})};
 let equipmentKey="",equipmentItems=null,equipmentCarry=null,equipmentScope="",equipmentRole=null;
 function selectEquipmentCarry(id){const s=session.state(),role=equipmentRole;if(!role||working||s.busy||s.pending||s.scope?.account!==equipmentScope||!isAtRoom(role==="Chef"?"well":"workshop"))return;if(id===equipmentCarry)equipmentCarry=null;else if(usableEquipment(equipmentItems,id,role))equipmentCarry=id;else return;render();}
 function equipmentFor(d,scope,role,enabled){
  if(scope?.account!==equipmentScope||role!==equipmentRole){equipmentScope=scope?.account??"";equipmentRole=role;equipmentCarry=null;}
  const next=enabled&&canReadEquipment(d,scope,role)?JSON.stringify([scope.account,scope.realm,d.height,role]):"";
  if(next!==equipmentKey){equipmentKey=next;equipmentItems=null;for(const reader of Object.values(estateEquipmentReaders))reader.reset();if(next)void Promise.resolve().then(()=>{if(next!==equipmentKey)return;return estateEquipmentReaders[role].read(d,scope,items=>{if(next!==equipmentKey||(session.state().scope?.account!==scope.account||session.state().scope?.realm!==scope.realm))return;equipmentItems=items;if(items!==null){if(!usableEquipment(items,equipmentCarry,role))equipmentCarry=null;render();}});});}
  return next?{role,tools:equipmentItems,carriedId:equipmentCarry,onCarry:selectEquipmentCarry}:null;
 }
 function render(){
  const s=session.state(),p=s.pending,active=working||s.busy,tradeActive=active&&["approve","confirm"].includes(phase),d=s.data??(p||tradeActive?s.displayData:null),inv=d?{...d.inventory,...(full?d.business?.stock:{})}:null,locked=active||!!p||!s.data||!inv?.claimed;
  const eqRole=doc.body.dataset.estate==="chef"?"Chef":doc.body.dataset.estate==="craftsman"?"Craftsman":selected?.id==="well"?"Chef":"Craftsman";
  const equipment=equipmentFor(d??s.displayData,s.scope,eqRole,v012&&!!doc.body.dataset.estate||v012&&["well","workshop"].includes(selected?.id));
  if(full)renderSession(s,locked,active);
  el("village-connect").hidden=!!s.scope||active;el("village-connect").disabled=working||s.busy||!!p;
  el("village-refresh").hidden=!!d||!s.scope||!!p||active;el("village-refresh").disabled=working||s.busy||!!p||!s.scope;
  el("village-receipt").hidden=active||p?.state!=="hash";el("village-receipt").disabled=working||s.busy;
  el("village-review").hidden=active||p?.state!=="request";el("village-reviewed").disabled=active||!el("village-review-check").checked;if(el("village-review").hidden)el("village-review-check").checked=false;
  el("village-account").textContent=s.scope?s.scope.account:"Not connected";el("village-account").hidden=true;el("village-account").title=s.scope?.account??"";
  el("village-wallet-label").textContent=tradeActive?(phase==="approve"?"Approve in Adena":"Finishing trade"):p?"Trade needs checking":active?"Connecting…":s.scope?"Connected":"Connect wallet";
  el("village-wallet-card").classList.toggle("wallet-compact",!!s.scope&&!!d);
  el("village-wallet-card").classList.toggle("wallet-working",active);
  const normalWalletMessage=["Ready to trade.","World profile refreshed.","Bag updated.","Trade complete.","Trade complete. Bag updated.","Gameplay session authorized.","Session revoked."].includes(walletMessage);
  el("village-wallet-card").hidden=v012&&selected?.id==="quests"&&!!s.scope&&!!d&&!active&&!p&&normalWalletMessage;
  const workshop=full&&selected?.id==="workshop",friendly=workshopWalletMessage(walletMessage),walletLocked=workshop&&!s.scope&&!active&&!p&&friendly.locked;
  const quest=v012&&selected?.id==="quests",questMessage=questWalletMessage(walletMessage),questLocked=quest&&!s.scope&&!active&&!p&&questMessage.locked;
  let balance=el("quest-header-balance");
  if(!balance){
   balance=doc.createElement("span");balance.id="quest-header-balance";balance.className="quest-header-balance";balance.hidden=true;
   for(const type of ["coin","bag"]){const part=doc.createElement("span");part.className="quest-balance-"+type;balance.append(part);}
   el("station-title").closest(".station-title").append(balance);
  }
  balance.hidden=!(quest&&s.scope&&inv?.claimed);
  balance.children[0].textContent=balance.hidden?"":inv.coins+" Coin";
  balance.children[1].textContent=balance.hidden?"":"Bag "+(d.business?d.business.used+"/"+d.business.capacity:"—");
  balance.title=balance.hidden?"":(inv.locked?inv.locked+" Coin reserved":"Shared inventory")+(p?". Read-only.":"");
  el("village-wallet-card").classList.toggle("workshop-wallet-locked",walletLocked);
  el("village-wallet-card").classList.toggle("quest-wallet-locked",questLocked);
  el("village-wallet-status").textContent=quest?questMessage.text:workshop?(!s.scope&&!active&&!p?(friendly.locked?friendly.text:"Connect Adena to craft and manage your materials."):friendly.text):walletMessage;
  el("village-connect").textContent=walletLocked?"Reconnect Adena":"Connect Adena";
  if(walletLocked)el("village-wallet-label").textContent="Your wallet is locked";
  if(questLocked)el("village-wallet-label").textContent=questMessage.title;
  const growRequests=el("grow-requests");if(growRequests)growRequests.disabled=questLocked||quest&&active;
  el("village-pending").textContent=p?.state==="hash"?p.hash:"";
  const hud=el("village-wallet-hud"),dialog=el("village-recovery-dialog");
  hud.hidden=!p&&!tradeActive;
  el("village-wallet-hud-label").textContent=tradeActive?"Trade in progress":p?.state==="hash"?"Checking trade":p?.correlation?"Finding your trade":"Review last trade";
  el("village-wallet-hud").disabled=tradeActive;
  el("village-header-review").hidden=!p||tradeActive;
  el("village-header-review").disabled=active;
  el("village-review-summary").textContent=p?.state==="hash"?"Checking your last trade. You won’t be charged twice by this check.":p?.correlation?"Looking for your last trade. Check Adena if you need to continue manually.":"We could not confirm your last trade. Check your Adena activity before continuing.";
  el("village-recovery-trigger").hidden=true;
  if(!p&&dialog.open)dialog.close();
  root.hidden=!selected||!["market","quests","well","assets","kitchen","workshop","warehouse","home"].includes(selected.id);
  body.replaceChildren();
  if(root.hidden||!selected)return;
  if(!s.scope){if(workshop&&isAtRoom("workshop")){const key=workshopStationId(atWorkshopStation()),station=key?WORKSHOP_RECIPES[key]:null,preview=section(station?.title??"Your workshop");preview.className="workshop-preview";line(preview,station?.live.length?"Available recipes":key==="pickup"?"Collect completed products after connecting.":key==="materials"||key==="storage"?"Connect to view your shared stock.":"Explore tools and their recipes before connecting.");if(station?.live.length){for(const item of station.live){const row=doc.createElement("div"),name=doc.createElement("strong");row.className="workshop-preview-item";row.append(artFor(item));name.textContent=itemName(item);row.append(name);preview.append(row);}}else if(!station){for(const title of ["Toolmaking","Woodworking","Assembly","Furniture"]){const row=doc.createElement("span");row.className="workshop-preview-label";row.textContent=title;preview.append(row);}}}return;}
  if(p&&!d){line(body,"Loading your inventory for browsing. Purchases are paused until your last trade is checked.");return;}
  if(!inv?.claimed){line(body,d?"Claim your World farm before trading.":"Refresh your bag.");return;}
  if(selected.id==="home"){const sec=section("Take a break"),n=d.needs;sec.className="estate-home-content";if(!n||!isAtRoom("home")){line(sec,"Walk inside to use your home.");return;}
   const meters=doc.createElement("div");meters.className="rest-meters";for(const [name,key] of [["Energy","energy"],["Hunger","satiety"],["Hydration","hydration"]]){const row=doc.createElement("div"),label=doc.createElement("strong"),meter=doc.createElement("meter");label.textContent=name+": "+n[key]+"/100";meter.min=0;meter.max=100;meter.value=n[key];meter.setAttribute("aria-label",name);row.append(label,meter);meters.append(row);}sec.append(meters);
   const controls=doc.createElement("div");controls.className="estate-home-actions";sec.append(controls);
   const actions=[["sleep","Sleep","energy"],["rest","Rest","energy"],["basicMeal","Eat basic meal","satiety"],["water","Drink water","hydration"]];
   const featured=actions.find(([, ,key])=>n[key]<100)?.[0]??"sleep";
   for(const [action,title,key] of actions){const control=button(title,()=>{if(isAtRoom("home"))void submit({action:"Recover",args:[action]});},locked||n[key]>=100);if(action===featured)control.className="home-primary";controls.append(control);}
   line(sec,"Wait for recovery to finish before resting again.");return;
  }
  if(full&&collectionView&&selected.id==="assets")return;
  if(full&&landView&&selected.id==="assets"){
   const offer=s.land;
   const sec=section("Farmland");sec.className="village-land-shop";
   const hero=doc.createElement("div");hero.className="land-shop-hero";
   const art=doc.createElement("img");art.src="./assets/nft/land.svg";art.alt="";
   const detail=doc.createElement("div"),title=doc.createElement("strong");title.textContent="One extra field";detail.append(title);line(detail,"Property NFT");hero.append(art,detail);sec.append(hero);
   if(offer){
    const price=doc.createElement("strong");price.className="land-shop-price";price.textContent=offer.cost+" Coin";detail.append(price);
    const meter=doc.createElement("meter");meter.min=0;meter.max=offer.max;meter.value=offer.owned;meter.setAttribute("aria-label","Owned fields");line(sec,offer.owned+" / "+offer.max+" fields owned");sec.append(meter);line(sec,"Balance: "+offer.coins+" Coin");
    if(!offer.enabled)line(sec,offer.owned>=offer.max?"All fields unlocked":"Need "+offer.missing+" more Coin");
   }else line(sec,"Refresh to check your land allowance.");
   sec.append(button(offer?.enabled?"Buy land for "+offer.cost+" Coin":offer&&offer.owned>=offer.max?"Land limit reached":offer?"Not enough Coin":"Buy land",()=>{if(offer?.enabled)void submit({action:"ExpandLand",args:[],expectedCost:offer.cost,expectedOwned:offer.owned});},locked||!offer?.enabled));
   const refresh=button("Refresh offer",()=>void task(()=>session.readLand()),locked);refresh.className="land-shop-refresh";sec.append(refresh);return;
  }
  if(full&&["market","quests"].includes(selected.id)){market(s,inv,locked);return;}
  if(!(full&&["warehouse","kitchen","well","workshop"].includes(selected.id)))line(body,inv.coins+" Coin · "+inv.locked+" reserved");
  if(selected.id==="market"){
   const sec=section("NPC exchange");
   form(sec,[["Supply",full?fullSupplies:["cornSeed","corn","fertilizer"]],["Quantity",null,1,12,1]],"BuySupply",x=>x,locked,"Buy supply");
   form(sec,[["Produce",full?fullGoods:goods],["Quantity",null,1,12,1]],"SellProduce",x=>x,locked,"Sell produce");
   line(sec,"Contract daily quota and fixed prices apply.");
  }
  if(selected.id==="quests"||selected.id==="market"){
   const sec=section("Request supplies");
   form(sec,[["Item",full?fullGoods:goods],["Quantity",null,1,100,1],["Total reward (Coin)",null,1,100000,5],["Deadline (seconds)",null,60,604800,3600]],"CreateOrder",x=>x,locked,"Post order");
   const list=section("Player orders · "+d.orders.length+" / "+d.orderCount);
   for(const o of d.orders){const a=doc.createElement("article");line(a,"#"+o.id+" · "+o.quantity+" "+o.item+" · "+o.reward+" Coin · "+o.status);
    for(const cmd of stationCommands(selected.id,o,inv,s.scope.account,Math.floor(Date.now()/1000)))a.append(button(labels[cmd.action],()=>void submit(cmd),locked));list.append(a);}
   list.append(button("Latest",()=>void task(()=>session.refresh()),locked),button("Older",()=>void task(()=>session.refresh(d.nextOrder)),locked||!d.nextOrder));
   if(full){const exchange=section("Barter exchange");form(exchange,[["Offer",fullGoods],["Request",fullGoods],["Offer quantity",null,1,100,1],["Request quantity",null,1,100,1],["Deadline (seconds)",null,60,604800,3600]],"CreateBarter",x=>x,locked,"Post exchange");if(d.barterError)line(exchange,"Barter read unavailable: "+d.barterError);else if(!d.barters?.rows.length)line(exchange,"No offers in this page.");for(const b of d.barters?.rows??[]){const row=doc.createElement("article");line(row,"#"+b.id+" · "+b.giveQty+" "+b.give+" for "+b.wantQty+" "+b.want+" · "+b.status);const action=barterAction(b,inv,s.scope.account,Math.floor(Date.now()/1000));if(action)row.append(button({AcceptBarter:"Accept exchange",CancelBarter:"Cancel exchange",ExpireBarter:"Expire exchange"}[action],()=>void submit({action,args:[b.id]}),locked));exchange.append(row);}exchange.append(button("Latest offers",()=>void task(()=>session.refresh()),locked),button("Older offers",()=>void task(()=>session.olderBarters()),locked||!d.barters?.next));}
  }
  function chefNav(items,current,change){
   const nav=doc.createElement("nav");nav.className="chef-tabs";nav.setAttribute("aria-label","Facility views");
   for(const [id,label] of items){const btn=button(label,()=>{change(id);render();});btn.setAttribute("aria-pressed",String(current===id));btn.dataset.chefTab=id;nav.append(btn);}body.append(nav);
  }
  function chefTile(parent,item,title,detail,action){
   const tile=doc.createElement("article"),copy=doc.createElement("div"),name=doc.createElement("strong");
   tile.className="chef-tile";if(item)tile.append(artFor(item));name.textContent=title;copy.append(name);line(copy,detail);tile.append(copy);if(action)tile.append(action);parent.append(tile);
  }
  const plannedFood=[["Pancake","Wheat · eggs · milk"],["Omelette","Eggs · bell pepper"],["Tomato Soup","Tomato · milk"],["Cabbage Rolls","Cabbage · wheat"],["Carrot Soup","Carrot · milk"],["Garden Salad","Lettuce · tomato · carrot"],["Stuffed Pepper","Bell pepper · corn"],["Pumpkin Pie","Pumpkin · wheat · eggs"],["Corn Soup","Corn · milk"],["Vegetable Stew","Vegetables · carrot · cabbage"],["Pizza","Wheat · tomato · bell pepper · milk"],["Sandwich","Bread · lettuce · eggs"]];
  const plannedDrinks=[["Carrot Juice","Carrot · water"],["Tomato Juice","Tomato · water"],["Vegetable Smoothie","Lettuce · carrot · tomato"],["Pumpkin Milkshake","Pumpkin · milk"],["Corn Milk","Corn · milk"],["Herbal Tea","Herbs · water"],["Honey Milk","Honey · milk"],["Coffee","Coffee beans · water"]];
  function futureList(parent,rows){line(parent,"Planned recipes · not available on the current realm.");for(const [name,detail] of rows)chefTile(parent,null,name,detail,null);}
  if(!full&&selected.id==="well"){
   const sec=section(full?"Café menu":"Take a break");const n=d.needs;const meters=doc.createElement("div");meters.className="rest-meters";for(const [name,key] of [["Energy","energy"],["Food","satiety"],["Water","hydration"]]){const row=doc.createElement("div"),label=doc.createElement("strong"),meter=doc.createElement("meter");label.textContent=name+" · "+n[key]+"/100";meter.min=0;meter.max=100;meter.value=n[key];meter.setAttribute("aria-label",name);row.append(label,meter);meters.append(row);}sec.append(meters);
   for(const [a,title] of [...(!full?[["rest","Rest"],["sleep","Sleep"]]:[]),["water","Drink water"],["basicMeal","Basic meal"],["egg","Eat egg"],["milk","Drink milk"]])sec.append(button(title,()=>{if(!full||isAtRoom("well"))void submit({action:"Recover",args:[a]});},locked||(full&&!isAtRoom("well"))||(a==="egg"&&!inv.eggs)||(a==="milk"&&!inv.milk)));
   if(full){sec.append(button("Eat breakfast",()=>{if(isAtRoom("well"))void submit({action:"EatMeal",args:[]});},locked||!isAtRoom("well")||!(d.business?.stock?.breakfast>0)));line(sec,"Walk to the café to eat or drink. Prepared breakfast is consumed from your shared bag.");}
  }
  if(v012&&["well","workshop"].includes(selected.id)){const chef=selected.id==="well";renderEstateProduction({doc,body,d,inv,role:chef?"Chef":"Craftsman",tab:chef?cafeTab:workshopTab,slot:chef?chefSlot:workshopSlot,setSlot:i=>{if(chef){chefSlot=i;chefChoice=null;}else{workshopSlot=i;workshopChoice=null;}render();},setTab:t=>{if(chef){cafeTab=t;chefChoice=null;}else{workshopTab=t;workshopChoice=null;}render();},choice:chef?chefChoice:workshopChoice,setChoice:key=>{if(chef)chefChoice=key;else workshopChoice=key;render();},locked:locked||!estateCanProduce(d,chef?"chef":"craftsman"),atStation:atWorkshopStation,atOutdoor:atOutdoorProduction,outdoor:outdoorProduction,isAtRoom,submit:c=>void submit(c),artFor,button,renderWarehouse,render,equipment});return;}
  if(full&&selected.id==="well"){
   if(!isAtRoom("well")){line(body,"Walk inside the café.");return;}
   chefNav([["cook","Kitchen"],["food","Food"],["drinks","Drinks"],["stock","Warehouse"]],cafeTab,v=>{cafeTab=v;});
   if(cafeTab==="stock"){
    const sec=section("Café warehouse");sec.className="chef-content";line(sec,"Your shared warehouse. Ingredients and prepared food are available across your workplaces.");
    const view=doc.createElement("div");sec.append(view);renderWarehouse(view,d,{locked,canAct:()=>isAtRoom("well"),submit:c=>void submit(c),doc});return;
   }
   if(cafeTab!=="cook"){
   const sec=section(cafeTab==="food"?"Today's menu":"Drinks");sec.className="chef-content";
   const n=d.needs;
   if(n){const metrics=doc.createElement("div");metrics.className="chef-needs";for(const [label,key] of [["Hunger","satiety"],["Hydration","hydration"]]){const cell=doc.createElement("div"),meter=doc.createElement("meter");meter.min=0;meter.max=100;meter.value=n[key];meter.setAttribute("aria-label",label);line(cell,label+" · "+n[key]+"/100");cell.append(meter);metrics.append(cell);}sec.append(metrics);}
   if(cafeTab==="food"){
    chefTile(sec,null,"Basic meal","Free recovery · cooldown applies",button("Eat",()=>{if(isAtRoom("well"))void submit({action:"Recover",args:["basicMeal"]});},locked||!n||n.satiety>=100));
    for(const [item,benefit] of [["bread","+30 hunger"],["breakfast","+35 hunger · +15 hydration"],["soup","+40 hunger · +30 hydration"]])chefTile(sec,item,itemName(item),stock(inv,item)+" in pantry · "+benefit,button("Eat",()=>{if(isAtRoom("well"))void submit({action:"EatFood",args:[item]});},locked||!stock(inv,item)||!n||(n.satiety>=100&&(item==="bread"||n.hydration>=100))));
    chefTile(sec,"eggs","Egg","From your pantry · +30 hunger",button("Eat",()=>{if(isAtRoom("well"))void submit({action:"Recover",args:["egg"]});},locked||!inv.eggs||!n||n.satiety>=100));
   }else{
    chefTile(sec,null,"Water","Free recovery · cooldown applies",button("Drink",()=>{if(isAtRoom("well"))void submit({action:"Recover",args:["water"]});},locked||!n||n.hydration>=100));
    chefTile(sec,"milk","Fresh milk",stock(inv,"milk")+" in pantry · +40 hydration",button("Drink",()=>{if(isAtRoom("well"))void submit({action:"Recover",args:["milk"]});},locked||!inv.milk||!n||(n.satiety>=100&&n.hydration>=100)));
    const future=doc.createElement("details"),summary=doc.createElement("summary");summary.textContent="Upcoming beverage menu";future.append(summary);futureList(future,plannedDrinks);sec.append(future);
   }
   line(sec,"Customer orders and café income require the next contract release.");return;
   }
  }
  if(full&&selected.id==="well"&&cafeTab==="cook"){
   if(!isAtRoom("well"))return;
   const b=d.business,info=d.kitchen??(b?.facilities?.Chef&&b.mealJobs?{slots:b.facilities.Chef.length,jobs:b.mealJobs,terms:b.terms}:null);
   if(!info||!b){line(body,"Kitchen status unavailable. Sync your bag.");return;}
   const kitchen=section("Recipe book");kitchen.className="chef-content";
   const chef=b.primary==="Chef"||b.secondary==="Chef",veg=(b.stock?.vegetables??0)+["tomato","cabbage","carrot","lettuce","bellPepper","pumpkin"].reduce((sum,k)=>sum+(b.stock?.[k]??0),0);
   const costs={breakfast:[["Wheat",1,inv.wheat],["Eggs",1,inv.eggs],["Milk",1,inv.milk]],bread:[["Wheat",2,inv.wheat]],soup:[["Vegetables",2,veg],["Milk",1,inv.milk]]};
   line(kitchen,(chef?"Chef kitchen":"Basic kitchen")+" · "+info.slots+" cooking stations");
   chefSlot=Math.max(0,Math.min(info.slots-1,chefSlot));
   const stations=doc.createElement("nav");stations.className="chef-slots";stations.setAttribute("aria-label","Cooking stations");
   for(let i=0;i<info.slots;i++){const job=info.jobs[i],status=!job?"Unknown":!job.ready?"Empty":job.ready<=Math.floor(Date.now()/1000)?"Ready":"Cooking",btn=button((i+1)+" · "+status,()=>{chefSlot=i;render();});btn.setAttribute("aria-pressed",String(i===chefSlot));stations.append(btn);}kitchen.append(stations);
   const job=info.jobs[chefSlot],i=chefSlot;
   if(!job)line(kitchen,"Station status unavailable.");
   else if(job.ready){const ready=job.ready<=Math.floor(Date.now()/1000);chefTile(kitchen,job.item,itemName(job.item),ready?"Ready to collect":"Cooking",button("Collect",()=>{if(isAtRoom("well"))void submit({action:"FinishMeal",args:[i]});},locked||!ready||b.used>=b.capacity));}
   else for(const item of chef?["bread","breakfast","soup"]:["bread","breakfast"]){
    const fee=b.secondary==="Chef"&&i>0?(info.terms?.fee??Infinity):0,enough=costs[item].every(([,n,have])=>have>=n)&&inv.coins>=fee;
    chefTile(kitchen,item,itemName(item),costs[item].map(([label,n,have])=>label+" "+have+"/"+n).join(" · ")+(Number.isFinite(fee)&&fee?" · "+fee+" Coin fee":""),button(enough?"Cook":"Missing supplies",()=>{if(isAtRoom("well"))void submit({action:"StartRecipe",args:[i,item]});},locked||!enough));
   }
   if(b.primary==="Chef"&&b.rules)kitchen.append(button("Upgrade kitchen · "+b.rules.facilityCost+" Coin",()=>{if(isAtRoom("well"))void submit({action:"UpgradeFacility",args:["Chef"]});},locked||info.slots>=b.rules.maxFacility||inv.coins<b.rules.facilityCost));
   const future=doc.createElement("details"),summary=doc.createElement("summary");summary.textContent="Upcoming food recipes";future.append(summary);futureList(future,plannedFood);kitchen.append(future);
  }
  if(full&&selected.id==="workshop"){
   const physical=workshopStationId(atWorkshopStation()),current=physical===workshopStation?physical:null,infoStation=current?WORKSHOP_RECIPES[current]:null;
   const inside=isAtRoom("workshop"),outdoor=current==="yard-saw"||current==="yard-fence";
   if(!inside&&!outdoor){line(body,"Walk to a workbench inside the workshop.");return;}
   const canUse=(id)=>isAtRoom("workshop")&&workshopStationId(atWorkshopStation())===id;
   const stockPoint=()=>isAtRoom("workshop")&&["materials","storage"].includes(workshopStationId(atWorkshopStation()));
   const b=d.business,info=d.workshop??(b?.facilities?.Craftsman?{jobs:b.facilities.Craftsman,terms:b.terms}:null);
   chefNav([["craft","Production"],["stock","Warehouse"],["catalog","Catalog"]],workshopTab,v=>{workshopTab=v;});
   if(workshopTab==="stock"){const sec=section("Workshop warehouse");sec.className="chef-content";line(sec,stockPoint()?"Shared materials and finished goods.":"Move to the material rack or finished-goods shelf to manage stock.");const view=doc.createElement("div");sec.append(view);renderWarehouse(view,d,{locked,canAct:stockPoint,submit:c=>{if(stockPoint())void submit(c);},doc});return;}
   if(workshopTab==="catalog"){const sec=section("Equipment catalogue");sec.className="chef-content";line(sec,"Additional equipment requires the next contract release.");for(const [key,station] of Object.entries(WORKSHOP_RECIPES)){if(!station.live.length&&!station.planned.length)continue;const group=doc.createElement("div");group.className="workshop-catalog-group";chefTile(group,null,station.title,[...station.live.map(item=>itemName(item)+" (available)"),...station.planned].join(" · "),null);sec.append(group);}return;}
   const sec=section(infoStation?.title??"Choose a work station");sec.className="chef-content village-kitchen";
   if(!info||!b){line(sec,"Workshop state unavailable. Sync your bag.");return;}
   line(sec,inv.coins+" Coin · "+b.used+"/"+b.capacity+" storage");
   const jobs=info.jobs;
   if(current==="pickup"){
    line(sec,"Collect completed products here.");
    let active=0;for(const [i,job] of jobs.entries()){if(!job.ready)continue;active++;const ready=job.ready<=Math.floor(Date.now()/1000);chefTile(sec,job.item,itemName(job.item),"Slot "+(i+1)+(ready?" · Ready to collect":" · Crafting"),button(ready?"Collect":"Crafting",()=>{if(canUse("pickup"))void submit({action:"FinishCraft",args:[i]});},locked||!ready||b.used>=b.capacity||!canUse("pickup")));}
    if(!active)line(sec,"No active production.");return;
   }
   if(current==="materials"||current==="storage"){line(sec,"Open the Warehouse tab to store or retrieve goods.");sec.append(button("Open warehouse",()=>{workshopTab="stock";render();}));return;}
   if(!infoStation){line(sec,"Walk to Tools, Woodworking, Assembly or Furniture to start production. Use the Pickup counter to collect completed goods.");
    for(const [i,job] of jobs.entries())if(job.ready)chefTile(sec,job.item,itemName(job.item),"Slot "+(i+1)+(job.ready<=Math.floor(Date.now()/1000)?" · Ready at pickup":" · Crafting"),null);
    if(b.primary==="Craftsman"&&b.rules)sec.append(button("Upgrade workshop · "+b.rules.facilityCost+" Coin",()=>{if(isAtRoom("workshop"))void submit({action:"UpgradeFacility",args:["Craftsman"]});},locked||jobs.length>=b.rules.maxFacility||inv.coins<b.rules.facilityCost));return;}
   const licensed=b.primary==="Craftsman"||b.secondary==="Craftsman",costs={tool:{wood:3},fence:{wood:2},parts:{wood:2},furniture:{wood:3,parts:1}};
   if(infoStation.live.length){
    const available=jobs.map((job,i)=>({job,i})).filter(({job})=>!job.ready);if(!available.some(({i})=>i===workshopSlot))workshopSlot=available[0]?.i??0;
    line(sec,"Choose a free production slot. All stations share your licensed capacity.");
    const slots=doc.createElement("nav");slots.className="chef-tabs";slots.setAttribute("aria-label","Production slots");
    for(const [i,job] of jobs.entries()){const btn=button("Slot "+(i+1)+(job.ready?" · Busy":""),()=>{workshopSlot=i;render();},!!job.ready);btn.setAttribute("aria-pressed",String(workshopSlot===i));slots.append(btn);}sec.append(slots);
    if(!available.length)line(sec,"All slots are occupied. Collect completed goods at Pickup.");
    for(const item of infoStation.live){const req=Object.entries(costs[item]),fee=b.secondary==="Craftsman"&&workshopSlot>0?(info.terms?.fee??Infinity):0,enough=req.every(([key,n])=>(inv[key]??0)>=n)&&inv.coins>=fee,allowed=item!=="furniture"||licensed;
     const action=button(!allowed?"Craftsman required":!available.length?"No free slot":!enough?"Missing materials":"Craft",()=>{if(canUse(current)&&workshopCanCraft(current,item)&&!jobs[workshopSlot]?.ready)void submit({action:"StartCraft",args:[workshopSlot,item]});},locked||!enough||!allowed||!available.length||!canUse(current));
     chefTile(sec,item,itemName(item),req.map(([key,n])=>itemName(key)+" "+(inv[key]??0)+"/"+n).join(" · ")+" · 60s"+(fee>0&&Number.isFinite(fee)?" · "+fee+" Coin":""),action);
    }
   }
   if(infoStation.planned.length){const future=doc.createElement("div");future.className="workshop-catalog-group";line(future,"Planned recipes · not available on the current realm.");for(const name of infoStation.planned)chefTile(future,null,name,"Next contract release",null);sec.append(future);}
  }
  if(selected.id==="assets"){
   const sec=section(full?"Bring your animal home":"Productive hens");
   if(full){const cow=selectedAnimal==="cow",price=cow?24:12,art=doc.createElement("img");art.className="animal-checkout-art";art.src="./assets/nft/"+selectedAnimal+".svg";art.alt="";sec.className="animal-checkout";sec.append(art);line(sec,(cow?"Cow":"Hen")+" for "+price+" Coin");line(sec,"Your balance: "+inv.coins+" Coin");sec.append(button("Buy "+selectedAnimal+" for "+price+" Coin",()=>void submit({action:cow?"BuyCow":"BuyHen",args:[]}),locked||inv.coins<price));line(sec,"Care for your animals back at your farm.");}
   else sec.append(button(labels.BuyHen,()=>void submit({action:"BuyHen",args:[]}),locked||inv.coins<12));
   if(pricedScene(s.scope?.realm)&&inv.role==="Rancher"){
    const ranch=section("Ranch property & animals");ranch.className="village-land-shop";
    if(d.ranchEstate&&d.starter?.state==="CLAIMED"){
     for(const c of d.ranchEstate.capacity){const row=doc.createElement("article");line(row,c.label+" · "+c.used+" / "+c.capacity+" slots");if(c.reserved)line(row,"An expansion is listed. Extra capacity is reserved.");const m=doc.createElement("meter");m.min=0;m.max=c.capacity;m.value=c.used;m.setAttribute("aria-label",c.label+" capacity");row.append(m);ranch.append(row);}
     line(ranch,"Hives "+d.ranchEstate.hives+" · Colonies "+d.ranchEstate.colonies);
     for(const o of ranchEstateOffers(d.ranchEstate,inv.coins)){const b=button(o.label+" · "+o.cost+" Coin",()=>{if(o.enabled)void submit(o.command);},locked||!o.enabled);ranch.append(b);}
     line(ranch,"NFTs appear in your ranch after confirmation. Assign colonies at your apiary.");
    }else line(ranch,"Claim your Rancher starter and sync to view verified capacity.");
   }
   for(const a of full?[]:d.assets){const row=doc.createElement("article");line(row,"Hen #"+a.id+" · "+(a.owner===s.scope.account?"Yours":a.owner)+" · "+(a.ready?"Production active":"Idle"));
    for(const c of stationCommands("assets",a,inv,s.scope.account,Math.floor(Date.now()/1000))){
     if(c.action==="TransferAsset"){const input=doc.createElement("input");input.placeholder="Recipient Onyx address";input.setAttribute("aria-label","Recipient Onyx address");input.autocomplete="off";row.append(input,button(labels[c.action],()=>{const to=input.value.trim();if(!validAddress(to)||to===s.scope.account){msg("Enter a different valid Onyx recipient.");return;}if(confirm("Transfer hen #"+a.id+" to "+to+"?"))void submit({action:c.action,args:[a.id,to]});},locked));}
     else row.append(button(labels[c.action],()=>void submit(c),locked));
    }sec.append(row);}
   if(!full)sec.append(button("Latest",()=>void task(()=>session.refresh()),locked),button("Older",()=>void task(()=>session.refresh(undefined,d.nextAsset)),locked||!d.nextAsset));
  }
 }
 if(full){
  const sessionDialog=el("village-session-dialog");
  // Refresh presentation only; no RPC, signing or trade redraw.
  doc.defaultView?.setInterval(()=>{
   if(!sessionDialog.open)return;
   const s=session.state(),busy=working||s.busy,locked=busy||!!s.pending||!s.data||!s.data.inventory?.claimed;
   renderSession(s,locked,busy);
  },1000);
  el("village-session-consent").onchange=()=>render();
  el("v012-session-enable").onclick=()=>{if(el("v012-session-enable").disabled||!el("village-session-consent").checked)return;void task(async()=>{sessionMessage="Approve session in Adena…";msg(sessionMessage);render();await session.gameplayAdmin(true,true);sessionMessage="Gameplay session authorized.";msg(sessionMessage);},true);};
  el("v012-session-end").onclick=()=>{if(el("v012-session-end").disabled)return;if(confirm("Revoke this gameplay session in Adena?"))void task(async()=>{sessionMessage="Revoking in Adena…";msg(sessionMessage);render();await session.gameplayAdmin(false,true);el("village-session-consent").checked=false;sessionMessage="Session revoked.";msg(sessionMessage);},true);};
 }
 const connect=(reportSession=false)=>task(async()=>{setPhase("connect","Checking Adena…");await session.connect();if(session.state().pending){msg("Browse while we check your last trade.");try{await session.preview();}catch{}}else msg("Ready to trade.");},reportSession);el("village-connect").onclick=()=>void connect();
 el("village-refresh").onclick=()=>void task(async()=>{await session.refresh();msg("World profile refreshed.");});
 el("village-receipt").onclick=()=>void task(async()=>{const r=await session.check();msg(r.status==="confirmed"?(r.refreshFailed?"Trade complete. Refresh your bag.":"Trade complete.") :r.status==="failed"?"Trade could not be completed.":"Still checking your trade.");if(r.status!=="pending")onSettled();});
 el("village-header-review").onclick=openRecovery;el("village-wallet-hud").onclick=openRecovery;el("village-recovery-trigger").onclick=openRecovery;el("village-recovery-close").onclick=()=>el("village-recovery-dialog").close();el("village-review-check").onchange=()=>{el("village-reviewed").disabled=working||session.state().busy||!el("village-review-check").checked;};
 doc.addEventListener("visibilitychange",()=>{if(!doc.hidden)scheduleRecovery();});
 el("village-reviewed").onclick=()=>{
  // Capture explicit consent before task() renders the busy state and resets the checkbox.
  if(working||session.state().busy||session.state().pending?.state!=="request"||!el("village-review-check").checked)return;
  void task(async()=>{await session.review();msg("Ready to trade.");});
 };
 window.addEventListener("beforeunload",e=>{if(working||session.state().pending){e.preventDefault();e.returnValue="";}});
 return {equipmentPresentation:()=>({role:equipmentRole,items:equipmentItems,id:equipmentCarry}),connect,refreshSession(){if(full){const s=session.state(),busy=working||s.busy;renderSession(s,busy||!!s.pending||!s.data||!s.data.inventory?.claimed,busy);}},setQuestView(id){if(selected?.id==="quests"&&["orders","barter"].includes(id)){marketView=id;render();}},setWorkshopStation(id){const next=workshopStationId(id);if(next!==workshopStation)workshopChoice=null;workshopStation=next;workshopTab=["materials","storage"].includes(workshopStation)?"stock":"craft";render();},setWorkshopTab(tab){if(["craft","stock","catalog"].includes(tab)){workshopTab=tab;workshopChoice=null;render();}},setCafeSlot(slot){if(Number.isInteger(slot)&&slot>=0){chefSlot=slot;render();}},setCafeTab(tab){if(["cook","food","drinks","stock"].includes(tab)){cafeTab=tab;render();}},submitAsset:command=>submit(command),setCollectionView(open){const next=!!open;if(next!==collectionView){collectionView=next;render();}},setLandView(open){landView=!!open;render();if(full&&landView&&selected?.id==="assets"&&!working&&session.state().data?.inventory.claimed&&!session.state().pending)void task(()=>session.readLand());},selectAnimal(kind){if(kind!=="hen"&&kind!=="cow")return;selectedAnimal=kind;render();},select(s){if(selected?.id!==s?.id){marketView=s?.id==="quests"?"orders":"buy";marketItem=null;quantity=1;category="seeds";cafeTab="food";chefSlot=0;chefChoice=null;workshopTab="craft";workshopStation=null;workshopSlot=0;workshopChoice=null;}selected=s;render();},state:session.state,
  resume:()=>task(async()=>{setPhase("connect","Checking your existing wallet…");try{await session.resume();if(session.state().pending){msg("Browse while we check your last trade.");try{await session.preview();}catch{}}else msg("Ready to trade.");}catch(e){msg(isWalletLocked(e)?e:session.state().scope?"Wallet connected. Sync to load your bag.":"Connect Adena to trade.");}}),
  sync:()=>task(async()=>{if(session.state().scope&&!session.state().pending){setPhase("sync","Updating your bag…");await session.refresh();msg("Bag updated.");}})};
}
