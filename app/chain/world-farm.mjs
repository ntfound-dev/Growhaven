import {bindStellarSession} from "./stellar-session-ui.mjs";
import {tutorialReceiptTracker} from "../ui/tutorial-receipt.mjs";
import {mountRpcStatus} from "../ui/rpc-status.mjs";
import {isFullSceneRealm,isStarterSceneRealm} from "./scene-realm.mjs";
import {mountAutoSignPresentation} from "../ui/auto-sign-ui.mjs";
import {WORLD_FULL_REALM,WORLD_V012_REALM} from "./gno-rpc.mjs";
import {emptyFarmView} from "../professions/farmer/farm.mjs";
import {assertFarmlandPlantCommand} from "../professions/farmer/land-market.mjs";
import {namedGoods} from "./economy-contract.mjs";
import {kitchenStockKeys,workshopStockKeys} from "./production-v012-catalog.mjs";
import {supplementalStockKeys} from "./inventory-v013.mjs";
import {createGnoAdapter} from "./gno.mjs";
import {createFarmSession} from "./farm-session.mjs";
// The scene is a view of the chain, not a second economy. Never persist this projection.
export function projectFarm(snapshot,business=null) {
 const view=emptyFarmView();
 if(snapshot?.claimed){
  view.coins=snapshot.coins;view.seeds=snapshot.seeds;view.wheat=snapshot.wheat;
  view.plots=(business?.land??snapshot.plots).map(p=>p.ready?{ready:p.ready*1000,watered:p.watered,planted:p.ready*1000-45000+(p.watered?15000:0)}:null);
 }
 return view;
}
// Shared account inventory, never inferred from the active worksite or offline save.
export function worldBag(profile){
 const i=profile?.inventory,s=profile?.business?.stock;
 if(!i?.claimed)return null;
 const items={coins:i.coins,locked:i.locked,seed:i.seeds,cornSeed:i.cornSeeds,wheat:i.wheat,corn:i.corn,eggs:i.eggs,milk:i.milk,fertilizer:i.fertilizer};
 if(s){items.vegetableSeed=s.vegetableSeeds;for(const k of ["vegetables","wood","breakfast","bread","soup","tool","parts","fence","furniture"])items[k]=s[k];for(const k of namedGoods){items[k+"Seed"]=s[k+"Seed"];items[k]=s[k];}for(const k of ["straw","pesticide","cropMedicine","herbal","coffee","grass","flower","fiber"]){if(Number.isSafeInteger(s[k]))items[k]=s[k];if(Number.isSafeInteger(s[k+"Seed"]))items[k+"Seed"]=s[k+"Seed"];}}
 if(s)for(const k of [...kitchenStockKeys,...workshopStockKeys,...supplementalStockKeys,"manure","syrup","beeMedicine"])if(Number.isSafeInteger(s[k])&&s[k]>=0)items[k]=s[k];
 const count=keys=>keys.reduce((n,k)=>Number.isSafeInteger(items[k])&&items[k]>=0?n+items[k]:n,0);
 return {items,seeds:count(["seed","cornSeed","vegetableSeed",...namedGoods.map(k=>k+"Seed"),"herbalSeed","coffeeSeed","grassSeed","flowerSeed","fiberSeed"]),crops:count(["wheat","corn","vegetables",...namedGoods,"herbal","coffee","grass","flower","fiber"]),used:profile.business?.used,capacity:profile.business?.capacity};
}
// Compatibility exports; scene routing and geometry are independent of wallet transactions.
export {professionWorkspaces,workspaceAccess,orderedWorkspaces,ownedWorkspaces,defaultWorkspace,retainWorkspace,workspaceLayerAllows,workspaceShopLayer,workspaceRoads} from "../professions/farmer/farm-workspaces.mjs?v=ranch10fix1";
export const commercialCrops=Object.freeze(["corn","vegetables","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin"]);
export function commercialCare(session,index,now,item="corn"){
 const p=session?.profile,b=p?.business,inv=p?.inventory,j=b?.cropJobs?.[index];
 if(session?.busy||session?.pending||!session?.snapshot?.claimed||!j||!inv)return [];
 if(!j.ready){
  const seeds=item==="corn"?inv.cornSeeds:item==="vegetables"?b.stock.vegetableSeeds:b.stock[item+"Seed"];
  return commercialCrops.includes(item)&&seeds>0?[{action:item==="corn"?"PlantCorn":item==="vegetables"?"PlantVegetables":"PlantNamedCrop",args:item==="corn"||item==="vegetables"?[index]:[index,item],label:"Plant"}]:[];
 }
 if(j.ready*1000<=now)return [{action:j.item==="corn"?"HarvestCorn":"HarvestVegetables",args:[index],label:"Harvest"}];
 const actions=[];
 if(!j.watered&&b.irrigation.water>0)actions.push({action:"WaterFarmerCrop",args:[index],label:"Water"});
 if(!j.fertilized&&inv.fertilizer>0)actions.push({action:j.item==="corn"?"FertilizeCorn":"FertilizeVegetables",args:[index],label:"Fertilize"});
 return actions;
}
export function worldAction(session,target,now) {
 const s=session.snapshot;
 if(session.busy||session.pending||!s?.claimed||!target)return null;
 if(target.type==="shop"){
  if(target.shop.id==="seed")return s.coins>=4?"buySeed":null;
  if(target.shop.id==="produce")return s.wheat>0?"sellWheat":null;
  return null;
 }
 const land=session.profile?.business?.land??s.plots;
 if(target.type!=="plot"||!Number.isInteger(target.i)||target.i<0||target.i>=land.length)return null;
 const p=land[target.i];
 if(!p.ready)return s.seeds>0?"plant":null;
 if(now>=p.ready*1000)return "harvest";
 return p.watered||session.profile?.business?.irrigation.water===0?null:"water";
}
// Explicit player-triggered batch, not autosign. Only choose eligible wheat plots
// within the live contract's three-plot and resource limits.
export function wheatQuickBatch(session,index,now) {
 const s=session?.snapshot,b=session?.profile?.business;
 if(!isFullSceneRealm(session?.scope?.realm)||!s?.claimed||!b||session.busy||session.pending||!Number.isInteger(index))return null;
 const land=b.land;
 if(!Array.isArray(land)||index<0||index>=land.length)return null;
 const action=worldAction(session,{type:"plot",i:index},now);
 if(!["plant","water","harvest"].includes(action))return null;
 const cap=Math.min(3,action==="plant"?s.seeds:action==="water"?b.irrigation.water:Math.floor((b.capacity-b.used)/2));
 if(!Number.isFinite(cap)||cap<2)return null;
 const ids=[index,...land.map((_,i)=>i).filter(i=>i!==index).sort((a,c)=>Math.abs(a-index)-Math.abs(c-index)||a-c)]
  .filter(i=>i<12&&worldAction(session,{type:"plot",i},now)===action).slice(0,cap).sort((a,c)=>a-c);
 if(ids.length<2)return null;
 const mask=ids.reduce((n,i)=>n|(1<<i),0),label=action[0].toUpperCase()+action.slice(1);
 return {action:label+"Batch",args:[mask],ids,label:label+" "+ids.length+" plots",gesture:action};
}
export function createWorldFarm({adapter=createGnoAdapter(),initialSession=null,onUpdate,onMessage,onTutorialConfirmed=()=>{},doc=document}) {
 const session=initialSession??createFarmSession(adapter);
 const tutorialReceipts=tutorialReceiptTracker(onTutorialConfirmed);
 const el=id=>doc.getElementById(id);
 let working=false,lastError="",phase="",pendingRead=false,detailsTimer=null,sessionDialogUpdate=null;
 const state=()=>({...session.state(),busy:working||session.state().busy,lastError,phase});
 function scheduleDetails(){
  if(detailsTimer!==null)clearTimeout(detailsTimer);detailsTimer=null;
  if(!state().profile?.detailsPending||state().busy||state().pending||doc.hidden||typeof session.refreshDetails!=="function")return;
  detailsTimer=setTimeout(async()=>{detailsTimer=null;try{if(await session.refreshDetails())render();}catch{/* Gameplay data stays usable; manual Sync can refresh details. */}},350);
 }
 function render() {
  const s=state();
  el("chain-account").textContent=s.scope?s.scope.account.slice(0,9)+"…"+s.scope.account.slice(-6):"Wallet disconnected";
  el("chain-claim").hidden=s.snapshot?.claimed!==false||!!s.pending;
  el("chain-check").hidden=!s.pending;
  el("chain-hash").hidden=!s.pending;
  el("chain-switch").setAttribute("aria-disabled",String(s.busy||!!s.pending));
  el("chain-refresh").disabled=s.busy||!!s.pending||!s.scope;
  el("chain-claim").disabled=s.busy||!!s.pending||s.snapshot?.claimed!==false;
  el("chain-check").disabled=s.busy||!s.pending;
  el("chain-hash").textContent=s.pending?.state==="request"?"Wallet request unresolved; review World actions":s.pending?.hash??lastHash;
  const sessionButton=el("gameplay-session-open");
  if(sessionButton){
   const gameplay=s.gameplay;
   sessionButton.hidden=!isFullSceneRealm(s.scope?.realm);
   sessionButton.disabled=(!session.stellarSession&&!gameplay?.available)||s.busy||!!s.pending||!s.snapshot?.claimed;
   const label=!gameplay?.available?"Unavailable":gameplay.unresolved?"Review":
    gameplay.active?"On":gameplay.address&&gameplay.expiresAt*1000<=Date.now()?"Expired":"Gameplay session";
   sessionButton.textContent="Auto-sign · "+label;
   sessionButton.setAttribute("aria-label","Auto-sign · "+label);
   sessionButton.dataset.sessionState=!gameplay?.available?"unavailable":gameplay.unresolved?"review":gameplay.active?"active":label==="Expired"?"expired":"off";
   sessionButton.title="Auto-sign · "+label;
   const reason=el("gameplay-session-reason");
   if(reason){
    reason.textContent=session.stellarSession?"":!gameplay?.available?"Gameplay sessions are unavailable here. Use Adena for each action.":
     s.pending?"Review the pending transaction first.":s.busy?"Wait for the current wallet request.":
     !s.snapshot?.claimed?"Claim and sync your farm first.":"";
    reason.hidden=sessionButton.hidden||!reason.textContent;
    if(reason.textContent)sessionButton.title+=" — "+reason.textContent;
   }
  }
  onUpdate(s);if(sessionDialogUpdate)sessionDialogUpdate();scheduleDetails();
 }
 let lastHash="";
 async function refreshWhileAwaiting(){
  const s=state();if(pendingRead||!isFullSceneRealm(s.scope?.realm)||!s.pending||phase!=="Awaiting Adena…"||doc.hidden||typeof session.refreshPendingView!=="function")return;
  pendingRead=true;try{await session.refreshPendingView();if(working)render();}catch{/* A failed read is not a receipt; keep recovery locked. */}finally{pendingRead=false;}
 }
 async function task(fn){
  if(working)return;
  working=true;lastError="";render();
  const poll=setInterval(()=>void refreshWhileAwaiting(),1800);
  try{await fn();}catch(e){lastError=String(e.message||"Wallet request failed.");onMessage(lastError);render();if(isFullSceneRealm(state().scope?.realm)&&state().pending?.state==="request"&&typeof session.refreshPendingView==="function"){try{await session.refreshPendingView();}catch{/* Preserve last verified display if RPC is unavailable. */}}}
  finally{clearInterval(poll);working=false;phase="";render();}
 }
 async function checkSubmitted(r){lastHash=r.hash;onMessage("Saving your progress…");if(!isFullSceneRealm(state().scope?.realm)){onMessage("Pending · check transaction before another action.");return;}phase="Confirming…";render();let receipt=await session.check();for(let i=0;i<5&&receipt.status==="pending";i++){await new Promise(resolve=>setTimeout(resolve,1500));receipt=await session.check();}if(receipt.status==="failed")throw Error("Action could not be completed.");onMessage(receipt.status==="pending"?"Still saving. Check progress.":receipt.status==="confirmed"?(receipt.refreshFailed?"Saved. Refresh your farm.":"Farm updated!") : "Action could not be completed.");return receipt;}
 const act=(action,plot)=>task(async()=>{
  const delegated=session.isDelegated?.({action:action[0].toUpperCase()+action.slice(1)})===true;phase=delegated?"Signing gameplay…":session.stellarSession?"Awaiting wallet…":"Awaiting Adena…";render();onMessage(delegated?"Saving your progress…":session.stellarSession?"Confirm in your wallet.":"Confirm in Adena to continue.");
  const scope=state().scope;const result=await session.submit(action,plot);
  tutorialReceipts.remember({action:action[0].toUpperCase()+action.slice(1)},scope,result);
  const receipt=await checkSubmitted(result);tutorialReceipts.settle(receipt,state().scope);
 });
 const actCommand=(command,{onSubmitted,onConfirmed}={})=>task(async()=>{
  if(typeof session.submitCommand!=="function")throw Error("World actions are unavailable in Valley");
  if(isStarterSceneRealm(state().scope?.realm))assertFarmlandPlantCommand(state().profile,command);
  const delegated=session.isDelegated?.(command)===true;phase=delegated?"Signing gameplay…":session.stellarSession?"Awaiting wallet…":"Awaiting Adena…";render();onMessage(delegated?"Submitting authorized gameplay action.":session.stellarSession?"Confirm in your wallet.":"Confirm in Adena to continue.");
  const scope=state().scope;const result=await session.submitCommand(command);
  tutorialReceipts.remember(command,scope,result);
  // A returned hash is submission evidence, not final confirmation. Presentation only.
  if(result?.hash)onSubmitted?.(result);
  const receipt=await checkSubmitted(result);if(receipt?.status==="confirmed")onConfirmed?.(receipt);tutorialReceipts.settle(receipt,state().scope);
 });
 el("chain-switch").addEventListener("click",e=>{if(state().busy||state().pending){e.preventDefault();onMessage("Resolve your wallet request or check the transaction first.");}});
 doc.addEventListener("visibilitychange",()=>{if(!doc.hidden){void refreshWhileAwaiting();scheduleDetails();}});
 window.addEventListener("focus",()=>void refreshWhileAwaiting());
 window.addEventListener("beforeunload",e=>{if(state().busy||state().pending){e.preventDefault();e.returnValue="";}});
 const refresh=()=>task(async()=>{await session.refresh();onMessage("Farm updated.");});
 el("chain-refresh").onclick=refresh;
 const hud=doc.querySelector?.(".valley-hud");
 if(hud)mountRpcStatus(hud,{onReconnect:()=>{const s=state();if(s.busy||s.pending)return;if(s.scope)void refresh();else if(s.stale&&typeof session.resume==="function")void task(()=>session.resume());}});
 el("chain-claim").onclick=()=>act("claim");
 el("chain-check").onclick=()=>task(async()=>{
  const r=await session.check();tutorialReceipts.settle(r,state().scope);
  onMessage(r.status==="pending"?"Still saving. Check progress.":r.status==="confirmed"?(r.refreshFailed?"Saved. Refresh your farm.":"Farm updated!"):"Action could not be completed.");
 });
 // Do not invoke onUpdate before the caller has assigned the controller.
 const reviewUnknown=confirmed=>task(async()=>{if(typeof session.reviewUnknown!=="function")throw Error("Use World recovery tools");await session.reviewUnknown(confirmed);onMessage("Wallet reviewed · farm refreshed.");});
 const refreshPendingView=()=>task(async()=>{await session.refreshPendingView();onMessage("Farm view refreshed. Review wallet history before another transaction.");});
 const sessionButton=el("gameplay-session-open"),dialog=el("gameplay-session-dialog");
 if(sessionButton&&dialog&&session.stellarSession)bindStellarSession(doc,session,true);
 else if(sessionButton&&dialog){
  const consent=el("gameplay-session-consent"),enable=el("gameplay-session-enable"),end=el("gameplay-session-end"),status=el("gameplay-session-status");
  const errorBox=el("gameplay-session-error"),hint=el("gameplay-session-hint"),presentation=mountAutoSignPresentation(dialog,consent);let adminError="",adminWorking=false,adminKind="";
  function updateSessionDialog(){
   const s=state(),g=s.gameplay??{},waiting=adminWorking||s.busy,{live,grant}=presentation.update(g,waiting||!!s.pending||!g.available);
   const message=waiting?(g.stage||(adminKind==="end"?"Ending session…":"Preparing wallet session…")):s.pending||g.unresolved?"Review Adena Activity and Manage Sessions. Do not resend.":live?"":g.address&&g.expiresAt*1000<=Date.now()?"Expired · revoke before starting again.":g.address?"Inactive · revoke before starting again.":"";
   if(status.textContent!==message)status.textContent=message;
   status.hidden=!message;status.dataset.state=waiting?"waiting":s.pending||g.unresolved?"review":live?"active":"off";
   if(errorBox){if(errorBox.textContent!==adminError)errorBox.textContent=adminError;errorBox.hidden=!adminError;}
   enable.hidden=grant;enable.disabled=waiting||!!s.pending||!g.available||grant||!!g.unresolved||!consent.checked;
   end.hidden=!grant;end.disabled=waiting||!!s.pending||!g.address;end.classList.toggle("game-danger",!!g.active);
   consent.disabled=waiting||grant;hint.hidden=grant||consent.checked;
   el("gameplay-session-close").disabled=false;
  }
  sessionDialogUpdate=()=>{if(dialog.open)updateSessionDialog();};
  sessionButton.onclick=()=>{consent.checked=false;updateSessionDialog();el("chain-world-panel").open=false;dialog.scrollTop=0;dialog.showModal();};
  doc.defaultView?.setInterval(()=>{if(dialog.open)updateSessionDialog();},1000);
  // Closing the UI never cancels or retries an outstanding wallet request.
  el("gameplay-session-close").onclick=()=>dialog.close();
  consent.onchange=updateSessionDialog;
  async function admin(kind){
   if(adminWorking||state().busy||state().pending)return;
   if(kind==="enable"&&(!consent.checked||enable.disabled))return;if(kind==="end"&&end.disabled)return;
   const minutes=kind==="enable"?presentation.minutes():undefined;
   adminError="";adminWorking=true;adminKind=kind;updateSessionDialog();
   const progressTimer=setInterval(()=>{if(dialog.open)updateSessionDialog();},500);
   try{await task(async()=>{phase="Awaiting Adena…";render();if(kind==="enable"){await session.enableGameplay(true,minutes);onMessage("Gameplay session authorized.");}else{await session.endGameplay(true);consent.checked=false;onMessage("Gameplay session revoked.");}});adminError=state().lastError||"";}finally{clearInterval(progressTimer);adminWorking=false;adminKind="";updateSessionDialog();}
   // Leave the verified Active state visible until the player dismisses the dialog.
  }
  enable.onclick=()=>void admin("enable");
  end.onclick=()=>void admin("end");
 }
 return {state,wardrobe:session.wardrobe,act,actCommand,render,refresh,reviewUnknown,refreshPendingView};
}
