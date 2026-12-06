import {WORLD_FULL_REALM} from "./gno-rpc.mjs";
import {fresh} from "../farm.mjs";
import {namedGoods} from "./economy-contract.mjs";
import {createGnoAdapter} from "./gno.mjs";
import {createFarmSession} from "./farm-session.mjs";
// The scene is a view of the chain, not a second economy. Never persist this projection.
export function projectFarm(snapshot,business=null) {
 const view=fresh();
 view.coins=0;view.seeds=0;view.wheat=0;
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
 if(s){items.vegetableSeed=s.vegetableSeeds;for(const k of ["vegetables","wood","breakfast","bread","soup","tool","parts","fence","furniture"])items[k]=s[k];for(const k of namedGoods){items[k+"Seed"]=s[k+"Seed"];items[k]=s[k];}}
 const count=keys=>keys.reduce((n,k)=>Number.isSafeInteger(items[k])&&items[k]>=0?n+items[k]:n,0);
 return {items,seeds:count(["seed","cornSeed","vegetableSeed",...namedGoods.map(k=>k+"Seed")]),crops:count(["wheat","corn","vegetables",...namedGoods]),used:profile.business?.used,capacity:profile.business?.capacity};
}
// Preserve the current location on role selection, unless access is actually lost.
export function retainWorkspace(profile,current="starter"){return ownedWorkspaces(profile).some(w=>w.id===current)?current:"starter";}
// Physical work areas are client layout, not independent transferable land titles.
export const professionWorkspaces=Object.freeze([
 Object.freeze({id:"starter",label:"Starter farm",role:"",x:2.35,z:.8,focus:"Land & irrigation",detail:"Wheat tutorial and expansion"}),
 Object.freeze({id:"farmer",label:"Farmer garden",role:"Farmer",x:0,z:-12.8,focus:"Farmer crops",detail:"Commercial crops and irrigation"}),
 Object.freeze({id:"rancher",label:"Rancher homestead",role:"Rancher",x:15,z:6.8,focus:"Rancher",detail:"Cow shed, chicken coop and animal production"}),
 Object.freeze({id:"chef",label:"Chef kitchen",role:"Chef",x:4,z:8.5,focus:"Chef",detail:"Cooking and food production"}),
 Object.freeze({id:"craftsman",label:"Craftsman workshop",role:"Craftsman",x:-13.5,z:2.4,focus:"Craftsman",detail:"Tools, components and furniture"})
]);
export function workspaceAccess(profile,id){
 const w=professionWorkspaces.find(v=>v.id===id);if(!w||!profile?.snapshot?.claimed)return null;
 if(!w.role)return "Starter";
 const b=profile.business;if(!b)return null;
 return b.primary===w.role?"Primary":b.secondary===w.role?"Secondary":"Basic";
}
export function orderedWorkspaces(profile){return professionWorkspaces.filter(w=>workspaceAccess(profile,w.id)).slice().sort((a,b)=>["Primary","Secondary","Starter","Basic"].indexOf(workspaceAccess(profile,a.id))-["Primary","Secondary","Starter","Basic"].indexOf(workspaceAccess(profile,b.id)));}
// Workspace routing is UI-only; contract role/capacity checks remain authoritative.
export function ownedWorkspaces(profile){return orderedWorkspaces(profile).filter(w=>workspaceAccess(profile,w.id)!=="Basic");}
export function defaultWorkspace(profile){return ownedWorkspaces(profile).find(w=>workspaceAccess(profile,w.id)==="Primary")?.id??"starter";}
export function workspaceLayerAllows(workspace,layer){return layer==="shared"||workspace===layer||(layer==="irrigation"||layer==="crop-market")&&["starter","farmer"].includes(workspace);}
export function workspaceShopLayer(id){return id==="tools"?"craftsman":id==="cafe"?"chef":id==="poultry"?"rancher":"crop-market";}
export function workspaceRoads(workspace,roads){
 const shared=["main","farmhouse","warehouse","village-lane"];
 const local={starter:["farm-gate","seed","produce","pond"],farmer:["seed","produce","pond"],rancher:["cattle","coop-lane","village-shops"],chef:["village-shops"],craftsman:["tools"]};
 const selected=roads.filter(r=>shared.includes(r.id)||(local[workspace]??[]).includes(r.id));
 return workspace==="farmer"?[...selected,{id:"garden-lane",x:0,z:-5.6,w:1.5,d:13.2}]:selected;
}
export const commercialCrops=Object.freeze(["corn","vegetables","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin"]);
export const commercialBeds=Object.freeze(Array.from({length:6},(_,i)=>Object.freeze({x:-4.7+(i%3)*4.7,z:-14.5-Math.floor(i/3)*3.4})));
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
 if(session?.scope?.realm!==WORLD_FULL_REALM||!s?.claimed||!b||session.busy||session.pending||!Number.isInteger(index))return null;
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
export function createWorldFarm({adapter=createGnoAdapter(),initialSession=null,onUpdate,onMessage,doc=document}) {
 const session=initialSession??createFarmSession(adapter);
 const el=id=>doc.getElementById(id);
 let working=false,lastError="",phase="",pendingRead=false,detailsTimer=null;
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
   sessionButton.hidden=s.scope?.realm!==WORLD_FULL_REALM;
   sessionButton.disabled=!gameplay?.available||s.busy||!!s.pending||!s.snapshot?.claimed;
   const label=!gameplay?.available?"Unavailable":gameplay.unresolved?"Review":
    gameplay.active?"On":gameplay.address&&gameplay.expiresAt*1000<=Date.now()?"Expired":"Gameplay session";
   sessionButton.textContent="Auto-sign · "+label;
   const reason=el("gameplay-session-reason");
   if(reason){
    reason.textContent=!gameplay?.available?"Gameplay sessions are unavailable here. Use Adena for each action.":
     s.pending?"Review the pending transaction first.":s.busy?"Wait for the current wallet request.":
     !s.snapshot?.claimed?"Claim and sync your farm first.":"";
    reason.hidden=sessionButton.hidden||!reason.textContent;
   }
  }
  onUpdate(s);scheduleDetails();
 }
 let lastHash="";
 async function refreshWhileAwaiting(){
  const s=state();if(pendingRead||s.scope?.realm!==WORLD_FULL_REALM||!s.pending||phase!=="Awaiting Adena…"||doc.hidden||typeof session.refreshPendingView!=="function")return;
  pendingRead=true;try{await session.refreshPendingView();if(working)render();}catch{/* A failed read is not a receipt; keep recovery locked. */}finally{pendingRead=false;}
 }
 async function task(fn){
  if(working)return;
  working=true;lastError="";render();
  const poll=setInterval(()=>void refreshWhileAwaiting(),1800);
  try{await fn();}catch(e){lastError=String(e.message||"Wallet request failed.");onMessage(lastError);render();if(state().scope?.realm===WORLD_FULL_REALM&&state().pending?.state==="request"&&typeof session.refreshPendingView==="function"){try{await session.refreshPendingView();}catch{/* Preserve last verified display if RPC is unavailable. */}}}
  finally{clearInterval(poll);working=false;phase="";render();}
 }
 async function checkSubmitted(r){lastHash=r.hash;onMessage("Saving your progress…");if(state().scope?.realm!==WORLD_FULL_REALM){onMessage("Pending · check transaction before another action.");return;}phase="Confirming…";render();let receipt=await session.check();for(let i=0;i<5&&receipt.status==="pending";i++){await new Promise(resolve=>setTimeout(resolve,1500));receipt=await session.check();}if(receipt.status==="failed")throw Error("Action could not be completed.");onMessage(receipt.status==="pending"?"Still saving. Check progress.":receipt.status==="confirmed"?(receipt.refreshFailed?"Saved. Refresh your farm.":"Farm updated!"):"Action could not be completed.");}
 const act=(action,plot)=>task(async()=>{
  const delegated=session.isDelegated?.({action:action[0].toUpperCase()+action.slice(1)})===true;phase=delegated?"Signing gameplay…":"Awaiting Adena…";render();onMessage(delegated?"Saving your progress…":"Confirm in Adena to continue.");
  await checkSubmitted(await session.submit(action,plot));
 });
 const actCommand=command=>task(async()=>{
  if(typeof session.submitCommand!=="function")throw Error("World actions are unavailable in Valley");
  const delegated=session.isDelegated?.(command)===true;phase=delegated?"Signing gameplay…":"Awaiting Adena…";render();onMessage(delegated?"Submitting authorized gameplay action.":"Confirm in Adena to continue.");
  await checkSubmitted(await session.submitCommand(command));
 });
 el("chain-switch").addEventListener("click",e=>{if(state().busy||state().pending){e.preventDefault();onMessage("Resolve your wallet request or check the transaction first.");}});
 doc.addEventListener("visibilitychange",()=>{if(!doc.hidden){void refreshWhileAwaiting();scheduleDetails();}});
 window.addEventListener("focus",()=>void refreshWhileAwaiting());
 window.addEventListener("beforeunload",e=>{if(state().busy||state().pending){e.preventDefault();e.returnValue="";}});
 el("chain-refresh").onclick=()=>task(async()=>{await session.refresh();onMessage("Farm updated.");});
 el("chain-claim").onclick=()=>act("claim");
 el("chain-check").onclick=()=>task(async()=>{
  const r=await session.check();
  onMessage(r.status==="pending"?"Still saving. Check progress.":r.status==="confirmed"?(r.refreshFailed?"Saved. Refresh your farm.":"Farm updated!"):"Action could not be completed.");
 });
 // Do not invoke onUpdate before the caller has assigned the controller.
 const reviewUnknown=confirmed=>task(async()=>{if(typeof session.reviewUnknown!=="function")throw Error("Use World recovery tools");await session.reviewUnknown(confirmed);onMessage("Wallet reviewed · farm refreshed.");});
 const refreshPendingView=()=>task(async()=>{await session.refreshPendingView();onMessage("Farm view refreshed. Review wallet history before another transaction.");});
 const sessionButton=el("gameplay-session-open"),dialog=el("gameplay-session-dialog");
 if(sessionButton&&dialog){
  const consent=el("gameplay-session-consent"),enable=el("gameplay-session-enable"),end=el("gameplay-session-end"),status=el("gameplay-session-status");
  function updateSessionDialog(){const s=state(),g=s.gameplay;status.textContent=g?.active?"Active · expires "+new Date(g.expiresAt*1000).toLocaleTimeString():g?.unresolved?"Authorization or revocation unresolved. Check Adena history and Manage Sessions.":g?.address&&g.expiresAt*1000<=Date.now()?"Expired · use manual signing or revoke the session.":g?.address?"Session inactive. Revoke before opening another.":"Off · Adena approval required for each action.";enable.disabled=s.busy||!!s.pending||!!g?.address||!consent.checked;end.disabled=s.busy||!!s.pending||!g?.address;}
  sessionButton.onclick=()=>{consent.checked=false;updateSessionDialog();el("chain-world-panel").open=false;dialog.showModal();};
  el("gameplay-session-close").onclick=()=>{if(!state().busy)dialog.close();};
  dialog.addEventListener("cancel",e=>{if(state().busy)e.preventDefault();});
  consent.onchange=updateSessionDialog;
  enable.onclick=async()=>{if(!consent.checked||state().busy)return;enable.disabled=true;await task(async()=>{phase="Awaiting Adena…";render();await session.enableGameplay(true);onMessage("Gameplay session authorized.");});updateSessionDialog();if(state().gameplay.active)dialog.close();};
  end.onclick=async()=>{end.disabled=true;await task(async()=>{phase="Awaiting Adena…";render();await session.endGameplay(true);onMessage("Gameplay session revoked.");});updateSessionDialog();};
 }
 return {state,act,actCommand,render,reviewUnknown,refreshPendingView};
}
