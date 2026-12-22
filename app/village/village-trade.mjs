import {tutorialReceiptTracker} from "../ui/tutorial-receipt.mjs";
import {createVillageMarketPanel} from "../market/village-market-panel.mjs?rev=general-market";
export {marketTabs} from "../market/village-market-panel.mjs";
export {stationCommands} from "../market/station-commands.mjs";
import {renderHomePanel} from "../player/home-panel.mjs";
import {renderLandShopPanel} from "../market/land-shop-panel.mjs";
import {renderLivestockShopPanel} from "../market/livestock-shop-panel.mjs";
import {createProductionPanelUI} from "../ui/production-panel-ui.mjs";
import {renderCafePanel} from "../professions/chef/cafe-panel.mjs";
import {renderWorkshopPanel} from "../professions/craftsman/workshop-panel.mjs";
import {isWalletLocked,workshopWalletMessage,questWalletMessage,sessionFeedback} from "../ui/wallet-feedback.mjs";
export {isWalletLocked,workshopWalletMessage,questWalletMessage};
import {bindStellarSession} from "../chain/stellar-session-ui.mjs";
import {createVillageSession} from "../chain/village-session.mjs";
export {createVillageSession};
import {mountAutoSignPresentation} from "../ui/auto-sign-ui.mjs";
import {renderEstateProduction} from "../world/estate-production-ui.mjs?rev=craftsman-stations-2";
import {chefWorkstation} from "../professions/chef/chef-workstations.mjs?rev=chef-workflow-7";
import {createProfessionEquipmentReader,canReadEquipment} from "../chain/profession-equipment.mjs";
import {usableEquipment} from "../world/profession-tool-scene.mjs";
import {estateCanProduce} from "../world/profession-estates.mjs";
import {craftsmanRecipes} from "../chain/production-v012-catalog.mjs";
import {workshopRecipeAt} from "../professions/craftsman/workshop-workstations.mjs";
import {WORKSHOP_RECIPES,workshopStationId} from "../professions/craftsman/workshop-scene.mjs?v=workshop50";
import {renderWarehouse} from "../ui/warehouse-ui.mjs";

import {marketArt} from "../market/market-art.mjs";
export function mountVillageTrade({doc=document,session=createVillageSession(),full=false,v012=false,isAtRoom=()=>false,onChange=()=>{},onSettled=()=>{},onConfirmed=()=>{},onTutorialConfirmed=()=>{},onCafeOffers=()=>false,atWorkshopStation=()=>null,atChefStation=()=>null,atOutdoorProduction=()=>null,outdoorProduction=()=>[]}={}){
 const el=id=>doc.getElementById(id),root=el("village-trade"),body=el("village-trade-body");
 const tutorialReceipts=tutorialReceiptTracker((command,receipt,scope,previousData)=>onTutorialConfirmed(command,receipt,previousData));
 let landView=false,collectionView=false,selectedAnimal="hen",selected=null,working=false,phase="",recoveryTimer=null,cafeTab="food",chefSlot=0,chefChoice=null,chefStation=null,workshopTab="craft",workshopStation=null,workshopSlot=0,workshopChoice=null;
 const cafePanelState={get cafeTab(){return cafeTab;},set cafeTab(v){cafeTab=v;},get chefSlot(){return chefSlot;},set chefSlot(v){chefSlot=v;}};
 const workshopPanelState={get workshopTab(){return workshopTab;},set workshopTab(v){workshopTab=v;},get workshopSlot(){return workshopSlot;},set workshopSlot(v){workshopSlot=v;},get workshopStation(){return workshopStation;}};
 const stellar=doc.body.dataset.network==="stellar";
 let walletMessage=stellar?"Connect your wallet to continue.":"Connect Adena to act here.",sessionMessage="";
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
 async function task(fn,reportSession=false){if(working)return;if(reportSession)sessionMessage="";working=true;render();try{await fn();}catch(e){msg(e);if(reportSession)sessionMessage=sessionFeedback(e);}finally{
  const s=session.state();if(full&&landView&&selected?.id==="assets"&&s.data?.inventory.claimed&&!s.pending&&!s.land){try{await session.readLand();}catch{/* No write without an authoritative offer. */}}
  working=false;phase="";render();onChange();scheduleRecovery();
 }}
 function submit(command){return task(async()=>{const {data:previousData,scope}=session.state();setPhase("approve",stellar?"Approve in your wallet…":"Approve in Adena…");try{const r=await session.submit(command);tutorialReceipts.remember(command,scope,r,previousData);setPhase("confirm","Confirming trade & updating your bag…");if(!full){msg("Pending · check before another transaction.");return;}let receipt=await session.check();for(let i=0;i<5&&receipt.status==="pending";i++){await new Promise(resolve=>setTimeout(resolve,1200));receipt=await session.check();}msg(receipt.status==="confirmed"?(receipt.refreshFailed?"Trade complete. Sync to refresh your bag.":"Trade complete. Bag updated."):receipt.status==="failed"?"Trade could not be completed.":"Still confirming. Check your transaction.");if(receipt.status==="confirmed"){onConfirmed(command,previousData);marketPanel.confirmed(command);}tutorialReceipts.settle(receipt,session.state().scope);if(receipt.status!=="pending")onSettled();}catch(e){msg(session.state().pending?stellar?"Check your last trade before sending another.":"Check your last trade in Adena before sending another.":e.message);}});}
 const itemName=item=>item==="seed"?"Wheat seeds":item.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,s=>s.toUpperCase()).replace(/ seed$/i," seeds");
 const stock=(inv,item)=>Number(inv[({seed:"seeds",cornSeed:"cornSeeds",vegetableSeed:"vegetableSeeds"})[item]??item]??0);
 const artFor=item=>{const img=doc.createElement("img");img.src=marketArt(item);img.alt="";img.width=72;img.height=66;img.decoding="async";img.className="market-art";return img;};
 const marketPanel=createVillageMarketPanel({doc,body,button,render,task,session,submit,section,line,itemName,stock,artFor,v012,getSelected:()=>selected,isWorking:()=>working});
 function scheduleRecovery(){
  if(recoveryTimer!==null)clearTimeout(recoveryTimer);recoveryTimer=null;
  const s=session.state(),p=s.pending;
  if(!full||working||s.busy||doc.hidden||!p||p.state==="request"&&!p.correlation)return;
  recoveryTimer=setTimeout(()=>{recoveryTimer=null;void task(async()=>{
   if(session.state().pending?.state==="request")await session.recover();
   if(session.state().pending?.state==="hash"){const receipt=await session.check();tutorialReceipts.settle(receipt,session.state().scope);if(receipt.status!=="pending"){msg(receipt.status==="confirmed"?(receipt.refreshFailed?"Trade complete. Sync your bag.":"Trade complete. Bag updated."):"Transaction failed. No retry sent.");onSettled();}}
  });},2500);
 }
 function openRecovery(){if(session.state().pending&&!el("village-recovery-dialog").open)el("village-recovery-dialog").showModal();}
 if(stellar)bindStellarSession(doc,session,false);
 const sessionPresentation=full&&!stellar?mountAutoSignPresentation(el("village-session-dialog"),el("village-session-consent")):null;
 function renderSession(s,locked,workingNow){
  if(stellar){el("v012-session").hidden=!s.scope;return;}
  const g=s.gameplay??{},enable=el("v012-session-enable"),end=el("v012-session-end"),consent=el("village-session-consent"),state=el("v012-session-state"),hint=el("village-session-hint"),notice=el("village-session-message");
  const {live,grant}=sessionPresentation.update(g,locked||!g.available);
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
  el("village-wallet-label").textContent=tradeActive?(phase==="approve"?stellar?"Approve in your wallet":"Approve in Adena":"Finishing trade"):p?"Trade needs checking":active?"Connecting…":s.scope?"Connected":"Connect wallet";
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
  if(stellar)el("village-wallet-status").textContent=walletMessage.replaceAll("Adena","your wallet");
  el("village-connect").textContent=stellar?"Connect wallet":walletLocked?"Reconnect Adena":"Connect Adena";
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
  if(stellar&&p)el("village-review-summary").textContent="Check your last trade before sending another.";
  el("village-recovery-trigger").hidden=true;
  if(!p&&dialog.open)dialog.close();
  root.hidden=!selected||!["market","quests","well","assets","kitchen","workshop","warehouse","home"].includes(selected.id);
  body.replaceChildren();
  if(root.hidden||!selected)return;
  if(!s.scope){if(workshop&&isAtRoom("workshop")){const key=workshopStationId(atWorkshopStation()),station=key?WORKSHOP_RECIPES[key]:null,recipes=v012?Object.keys(craftsmanRecipes).filter(item=>workshopRecipeAt(key,item,craftsmanRecipes[item],atOutdoorProduction(),outdoorProduction())):station?.live??[],preview=section(atOutdoorProduction()?.label??station?.title??"Your workshop");preview.className="workshop-preview";line(preview,recipes.length?"Available recipes":key==="pickup"?"Collect completed products after connecting.":key==="materials"||key==="storage"?"Connect to view your shared stock.":"Explore tools and their recipes before connecting.");if(recipes.length){for(const item of recipes){const row=doc.createElement("div"),name=doc.createElement("strong");row.className="workshop-preview-item";row.append(artFor(item));name.textContent=itemName(item);row.append(name);preview.append(row);}}else if(!station){for(const title of ["Toolmaking","Woodworking","Assembly","Furniture"]){const row=doc.createElement("span");row.className="workshop-preview-label";row.textContent=title;preview.append(row);}}}return;}
  if(p&&!d){line(body,"Loading your inventory for browsing. Purchases are paused until your last trade is checked.");return;}
  if(!inv?.claimed){line(body,d?"Claim your World farm before trading.":"Refresh your bag.");return;}
  if(selected.id==="home"){renderHomePanel({doc,d,section,line,button,isAtRoom,submit,locked});return;}
  if(full&&collectionView&&selected.id==="assets")return;
  if(full&&landView&&selected.id==="assets"){renderLandShopPanel({doc,s,section,line,button,submit,locked,task,session});return;}
  if(full&&["market","quests"].includes(selected.id)){marketPanel.renderMarket(s,inv,locked);return;}
  if(!(full&&["warehouse","kitchen","well","workshop"].includes(selected.id)))line(body,inv.coins+" Coin · "+inv.locked+" reserved");
  if(["market","quests"].includes(selected.id)){line(body,"Open the current Growhaven world to trade.");return;}
  const productionUI=createProductionPanelUI({doc,body,button,render,artFor,line});
  if(v012&&["well","workshop"].includes(selected.id)){const chef=selected.id==="well";if(!estateCanProduce(d,chef?"chef":"craftsman")){const role=chef?"Chef":"Craftsman";const visitor=inv.role&&inv.role!==role;const notice=section(visitor?"Visiting "+(chef?"the Café":"the workshop"):"Workplace not unlocked");line(notice,visitor?(chef?"You can explore the Café. Cooking, pantry stock and café management are for the owner.":"You can explore the workshop. Crafting and storage are for the owner."):"Claim your profession starter pack and property before working here.");if(visitor)line(notice,"Customer services are not enabled for this visit.");return;}renderEstateProduction({doc,body,d,inv,role:chef?"Chef":"Craftsman",chefStation,atChefStation,workshopStation,tab:chef?cafeTab:workshopTab,slot:chef?chefSlot:workshopSlot,setSlot:i=>{if(chef){chefSlot=i;chefChoice=null;}else{workshopSlot=i;workshopChoice=null;}render();},setTab:t=>{if(chef){cafeTab=t;chefChoice=null;}else{workshopTab=t;workshopChoice=null;}render();},choice:chef?chefChoice:workshopChoice,setChoice:key=>{if(chef)chefChoice=key;else workshopChoice=key;render();},locked:locked||!estateCanProduce(d,chef?"chef":"craftsman"),atStation:atWorkshopStation,atOutdoor:atOutdoorProduction,outdoor:outdoorProduction,isAtRoom,submit:c=>void submit(c),artFor,button,renderWarehouse,render,equipment,openCafeOffers:onCafeOffers});return;}
  if(selected.id==="well"){renderCafePanel({...productionUI,doc,body,d,inv,selected,full,locked,isAtRoom,submit,section,line,button,render,renderWarehouse,itemName,stock,state:cafePanelState});return;}
  if(full&&selected.id==="workshop"){renderWorkshopPanel({...productionUI,doc,body,d,inv,selected,full,locked,isAtRoom,submit,section,line,button,render,renderWarehouse,itemName,atWorkshopStation,state:workshopPanelState});return;}
  if(selected.id==="assets")renderLivestockShopPanel({doc,full,selectedAnimal,section,line,button,d,inv,s,submit,locked,task,session,msg});
 }
 if(full&&!stellar){
  const sessionDialog=el("village-session-dialog");
  // Refresh presentation only; no RPC, signing or trade redraw.
  doc.defaultView?.setInterval(()=>{
   if(!sessionDialog.open)return;
   const s=session.state(),busy=working||s.busy,locked=busy||!!s.pending||!s.data||!s.data.inventory?.claimed;
   renderSession(s,locked,busy);
  },1000);
  el("village-session-consent").onchange=()=>render();
  el("v012-session-enable").onclick=()=>{if(el("v012-session-enable").disabled||!el("village-session-consent").checked)return;const minutes=sessionPresentation.minutes();void task(async()=>{sessionMessage="Approve session in Adena…";msg(sessionMessage);render();await session.gameplayAdmin(true,true,minutes);sessionMessage="Gameplay session authorized.";msg(sessionMessage);},true);};
  el("v012-session-end").onclick=()=>{if(el("v012-session-end").disabled)return;if(confirm("Revoke this gameplay session in Adena?"))void task(async()=>{sessionMessage="Revoking in Adena…";msg(sessionMessage);render();await session.gameplayAdmin(false,true);el("village-session-consent").checked=false;sessionMessage="Session revoked.";msg(sessionMessage);},true);};
 }
 const connect=(reportSession=false)=>task(async()=>{setPhase("connect",stellar?"Checking wallet…":"Checking Adena…");await session.connect();if(session.state().pending){msg("Browse while we check your last trade.");try{await session.preview();}catch{}}else msg("Ready to trade.");},reportSession);el("village-connect").onclick=()=>void connect();
 el("village-refresh").onclick=()=>void task(async()=>{await session.refresh();msg("World profile refreshed.");});
 el("village-receipt").onclick=()=>void task(async()=>{const r=await session.check();tutorialReceipts.settle(r,session.state().scope);msg(r.status==="confirmed"?(r.refreshFailed?"Trade complete. Refresh your bag.":"Trade complete.") :r.status==="failed"?"Trade could not be completed.":"Still checking your trade.");if(r.status!=="pending")onSettled();});
 el("village-header-review").onclick=openRecovery;el("village-wallet-hud").onclick=openRecovery;el("village-recovery-trigger").onclick=openRecovery;el("village-recovery-close").onclick=()=>el("village-recovery-dialog").close();el("village-review-check").onchange=()=>{el("village-reviewed").disabled=working||session.state().busy||!el("village-review-check").checked;};
 doc.addEventListener("visibilitychange",()=>{if(!doc.hidden)scheduleRecovery();});
 el("village-reviewed").onclick=()=>{
  // Capture explicit consent before task() renders the busy state and resets the checkbox.
  if(working||session.state().busy||session.state().pending?.state!=="request"||!el("village-review-check").checked)return;
  void task(async()=>{await session.review();msg("Ready to trade.");});
 };
 window.addEventListener("beforeunload",e=>{if(working||session.state().pending){e.preventDefault();e.returnValue="";}});
 return {wardrobe:session.wardrobe,equipmentPresentation:()=>({role:equipmentRole,items:equipmentItems,id:equipmentCarry}),connect,refreshSession(){if(full){const s=session.state(),busy=working||s.busy;renderSession(s,busy||!!s.pending||!s.data||!s.data.inventory?.claimed,busy);}},setQuestView:marketPanel.setQuestView,setWorkshopStation(id){const next=id==="estate-timber"?id:workshopStationId(id);if(next!==workshopStation)workshopChoice=null;workshopStation=next;workshopTab=["materials","storage"].includes(workshopStation)?"stock":!workshopStation&&v012?"manage":"craft";render();},workshopStationTitle(){const outdoor=atOutdoorProduction();if(outdoor?.facility==="workshop"&&workshopStationId(outdoor.id)===workshopStation)return outdoor.label;return workshopStation==="estate-timber"?"Timber yard":!workshopStation&&workshopTab==="manage"?"Workshop office":WORKSHOP_RECIPES[workshopStation]?.title??null;},setWorkshopTab(tab){if(["craft","stock","catalog"].includes(tab)){workshopTab=tab;workshopChoice=null;render();}},setChefStation(id){const next=chefWorkstation(id)?.id??null;if(next!==chefStation){chefChoice=null;cafeTab=chefWorkstation(next)?.kind==="service"?"orders":"food";}chefStation=next;const station=chefWorkstation(next);if(Number.isInteger(station?.slot))chefSlot=station.slot;render();},chefStationTitle(){return chefWorkstation(chefStation)?.title??null;},setCafeSlot(slot){if(Number.isInteger(slot)&&slot>=0){chefSlot=slot;render();}},setCafeTab(tab){if(["cook","food","drinks","stock"].includes(tab)){cafeTab=tab;render();}},submitAsset:command=>submit(command),setCollectionView(open){const next=!!open;if(next!==collectionView){collectionView=next;render();}},setLandView(open){landView=!!open;render();if(full&&landView&&selected?.id==="assets"&&!working&&session.state().data?.inventory.claimed&&!session.state().pending)void task(()=>session.readLand());},selectAnimal(kind){if(kind!=="hen"&&kind!=="cow")return;selectedAnimal=kind;render();},select(s){if(selected?.id!==s?.id){marketPanel.reset(s);cafeTab="food";chefSlot=0;chefChoice=null;chefStation=null;workshopTab="craft";workshopStation=null;workshopSlot=0;workshopChoice=null;}selected=s;render();},state:session.state,
  resume:()=>task(async()=>{setPhase("connect","Checking your existing wallet…");try{await session.resume();if(session.state().pending){msg("Browse while we check your last trade.");try{await session.preview();}catch{}}else msg("Ready to trade.");}catch(e){msg(isWalletLocked(e)?e:session.state().scope?"Wallet connected. Sync to load your bag.":"Connect Adena to trade.");}}),
  sync:()=>task(async()=>{if(session.state().scope&&!session.state().pending){setPhase("sync","Updating your bag…");await session.refresh();msg("Bag updated.");}})};
}
