import {renderProfessionTutorial} from "../ui/profession-tutorial.mjs?v=guide-audit5";
import {adventureReferenceRole} from "../ui/adventure-tutorial.mjs?v=guide-audit5";
import {installHudVisibility} from "../ui/hud-visibility.mjs";
import {mountRpcStatus} from "../ui/rpc-status.mjs";
import {marketArt} from "../market/market-art.mjs";
import {growArt} from "../market/grow-conversion-ui.mjs";
import {clampCameraZoom,nextCameraZoom,clampCameraPitch} from "../ui/camera-gestures.mjs";
import {mountPlayerSettings} from "../ui/player-settings.mjs";
import {mountAdventureBag} from "../player/adventure-inventory.mjs";
import {createRpc,GROW_REALM} from "../chain/gno-rpc.mjs";
import {parseGrowAmount,GROW_MAX} from "../chain/grow-contract.mjs";
import {formatMicro} from "../chain/market-v012-reader.mjs";
import {mountGameWardrobe,wardrobeControls} from "../player/game-wardrobe-v015.mjs";
// Shared controls for Village and both profession estates. Presentation only.
import {estateHudState,renderResourceMetrics} from "../world/profession-resources.mjs?rev=player-identity";
import {releaseHome} from "../chain/release-route.mjs";
export const cameraSettings=(yaw,zoom,indoors=false)=>({yaw:indoors?0:yaw,zoom:clampCameraZoom(zoom,indoors)});

/** Size the map against the visible game surface and reserve the navigation dock.
 * Only layout changes trigger work; no per-frame measurement or input interception.
 */
function mountVillageMapLayout(doc,root,map,dock,walletHud){
 const win=doc.defaultView;
 const gap=8,chrome=36;
 let frame=0;
 function layout(){
  frame=0;
  if(!map.classList.contains("map-expanded"))return;
  const surface=doc.body.getBoundingClientRect(),hud=root.getBoundingClientRect(),actions=dock.getBoundingClientRect();
  const left=surface.left+gap,right=surface.right-gap,bottom=surface.bottom-gap;
  const top=Math.max(surface.top+gap,hud.bottom+5);
  const preferred=Math.min(210,Math.floor(surface.width*.58),Math.floor(surface.height*.42),right-left);
  const above=Math.max(0,Math.min(actions.top-gap,bottom)-top-chrome);
  const beside=Math.max(0,Math.min(actions.left-gap,right)-left);
  const vertical=Math.max(0,bottom-top-chrome);
  let size=Math.min(preferred,above),x=right-size;
  // Short screens place the map beside the action dock rather than over it.
  const sideSize=Math.min(preferred,beside,vertical);
  if(sideSize>size){
   size=sideSize;x=Math.min(actions.left-gap,right)-size;
  }
  size=Math.max(0,Math.floor(size));
  for(const [name,value] of Object.entries({"--map-top":Math.round(top-hud.top)+"px","--map-left":Math.max(0,Math.floor(x-hud.left))+"px","--map-right":"auto","--map-width":size+"px"})){
   if(map.style.getPropertyValue(name)!==value)map.style.setProperty(name,value);
  }
 }
 function schedule(){if(!frame)frame=win.requestAnimationFrame(layout);}
 const observer=new win.ResizeObserver(schedule);
 for(const element of [doc.body,root,dock])observer.observe(element);
 const changes=new win.MutationObserver(schedule);
 changes.observe(map,{attributes:true,attributeFilter:["class"]});
 changes.observe(walletHud,{attributes:true,attributeFilter:["hidden"]});
 win.addEventListener("resize",schedule);
 win.visualViewport?.addEventListener("resize",schedule);
 schedule();
}

export function mountVillageHUD({doc=document,full,v012,release,estate,trading,openDirectory,openMap,showFeed,guideToExit,guideToReferral,openVisits,openTutorial=()=>false}){
 const el=id=>doc.getElementById(id),root=el("village-game-hud"),menu=el("village-game-menu"),camera=el("village-camera-actions"),session=el("village-session-dialog");
 let yaw=0,pitch=0,zoom=1,menuPage="home",growRequest=0,growAccount=null,drawPortrait=null;
 for(const img of menu.querySelectorAll("[data-currency-art]"))img.src=img.dataset.currencyArt==="coin"?marketArt("coins"):growArt;
 mountPlayerSettings(menu.querySelector('[data-menu-page="settings"]'));
 const inventoryView=mountAdventureBag(el("adventure-bag")),pages=[...menu.querySelectorAll("[data-menu-page]")];
 const guideButton=el("village-menu-guide-open"),guideRoot=el("village-profession-guide");
 if(guideButton)guideButton.hidden=!v012||!estate;
 const guideRole=()=>{const s=trading.state();return adventureReferenceRole({scope:s.scope,profile:s.data??s.displayData??s.lastKnownProfile});};
 function selectMenu(page){if(page==="guide"&&openTutorial()){if(menu.open)menu.close();return;}menuPage=page;for(const p of pages)p.hidden=p.dataset.menuPage!==page;el("village-menu-title").textContent=({home:"Menu",wallet:"Wallet",character:"Character",inventory:"Inventory",community:"Community",settings:"Settings",guide:"Tutorial"})[page];menu.scrollTop=0;if(page==="guide"&&guideRoot)renderProfessionTutorial(guideRoot,guideRole(),doc);if(page==="inventory"){inventoryView.reset();refresh();}if(page==="settings"){const graphics=el("graphics-menu");if(graphics)graphics.open=true;}if(page==="wallet"||page==="character")refresh();}
 for(const b of menu.querySelectorAll("[data-menu-open]"))b.onclick=()=>selectMenu(b.dataset.menuOpen);
 for(const b of menu.querySelectorAll("[data-menu-back]"))b.onclick=()=>selectMenu("home");
 const stellar=doc.body.dataset.network==="stellar";
 const accountHome=stellar?"./?network=stellar&entry=manage#account-setup":releaseHome(release);
 el("village-profile-link").href=accountHome;
 function showGrow(value){el("village-menu-grow").textContent=value;el("adventure-wallet-grow").textContent=value;}
 async function refreshGrow(){const account=trading.state().scope?.account,request=++growRequest;growAccount=account??null;showGrow("—");if(!account||stellar)return;try{const raw=await createRpc().queryRealm(GROW_REALM,"BalanceOf",account);if(request===growRequest&&trading.state().scope?.account===account)showGrow(formatMicro(parseGrowAmount(raw,GROW_MAX)));}catch{/* Unavailable balance stays unknown. */}}
 menu.addEventListener("close",()=>{growRequest++;});
 const wardrobe=trading.wardrobe
  ?mountGameWardrobe(el("game-wardrobe-v015"),wardrobeControls(trading.wardrobe,trading.submitAsset))
  :mountGameWardrobe(el("game-wardrobe-v015"));
 menu.addEventListener("close",()=>wardrobe.destroy());
 root.hidden=!full;
 if(full&&!stellar)mountRpcStatus(menu.querySelector('[data-menu-page="wallet"]'),{onReconnect:()=>{const s=trading.state();if(s.busy||s.pending||!(s.scope||s.walletIdentity?.state==="connected"))return;if(s.scope)void trading.sync();else void trading.resume();}});
 const resources=el("estate-resource-hud");
 resources.hidden=!full||!estate;
 const resourceCells=resources.querySelectorAll(".estate-resource");
 const professionBadge=doc.createElement("span");professionBadge.id="village-profession-badge";professionBadge.hidden=true;
 const nextHint=el("village-next-hint"),hintKey="growhaven:quest-board-visited:"+(release??"legacy");
 let questVisited=false;
 try{questVisited=doc.defaultView?.sessionStorage?.getItem(hintKey)==="1";}catch{/* Storage may be unavailable. */}
 function updateQuestHint(visited=false){if(visited&&!questVisited){questVisited=true;try{doc.defaultView?.sessionStorage?.setItem(hintKey,"1");}catch{/* Presentation only. */}}nextHint.hidden=!v012||!!estate||questVisited;}
 updateQuestHint();
 if(full)el("phone-shortcut").hidden=!!estate;
 const dialogs=[menu,session],cameraTrigger=el("village-camera-toggle");
 const setCameraOpen=open=>{camera.hidden=!open;cameraTrigger.setAttribute("aria-expanded",String(open));};
 if(full){
  const header=doc.querySelector(".village-header"),gate=el("return-farm"),menuButton=el("village-menu-toggle"),toolbar=el("village-map-trigger").parentElement;
  const left=doc.createElement("div"),right=doc.createElement("div"),leftActions=doc.createElement("div"),leftToggle=doc.createElement("button"),rightToggle=doc.createElement("button");
  left.className="hud-side hud-side-left";right.className="hud-side hud-side-right";
  leftActions.className="village-left-actions";leftActions.id="village-left-actions";
  leftToggle.id="village-location-toggle";rightToggle.id="village-resource-toggle";
  leftToggle.className=rightToggle.className="farm-hud-disclosure";header.id="village-location-readout";toolbar.id="village-right-tools";
  header.querySelector("h1").textContent=estate?.title??"Public Village";
  leftActions.append(menuButton,gate);left.append(leftToggle,professionBadge,header,leftActions);
  right.append(rightToggle);if(estate)right.append(resources);right.append(toolbar);
  const map=el("village-map");
  root.classList.add("game-hud-row");root.append(left,right,map);
  mountVillageMapLayout(doc,root,map,doc.querySelector(".village-dock"),el("village-wallet-hud"));
  installHudVisibility(doc,leftToggle,{key:estate?"growhaven-farm-location-v1":"growhaven-village-location-v2",defaultOpen:!estate,targets:[header,leftActions],label:"location and menu",onChange:shown=>{if(!shown&&menu.open)menu.close();}});
  installHudVisibility(doc,rightToggle,{key:estate?"growhaven-farm-resources-v1":"growhaven-village-resources-v2",defaultOpen:!estate,targets:estate?[resources,toolbar]:[toolbar],label:estate?"resources and game tools":"game tools",onChange:shown=>{if(!shown){setCameraOpen(false);openMap(false);}}});
 }
 const open=d=>{setCameraOpen(false);for(const other of dialogs)if(other!==d&&other.open)other.close();if(!d.open)d.showModal();};
 for(const [id,d] of [["village-menu-toggle",menu],["village-session-toggle",session]])el(id).onclick=()=>{refresh();if(d===menu){for(const detail of menu.querySelectorAll("details"))detail.open=false;selectMenu("home");void refreshGrow();}else{trading.refreshSession?.();session.scrollTop=0;}open(d);if(d===menu)refresh();};
 for(const d of dialogs){d.querySelector("[data-close]").onclick=()=>d.close();d.addEventListener("close",()=>root.querySelector('[aria-controls="'+d.id+'"]')?.focus());}
 cameraTrigger.onclick=()=>setCameraOpen(camera.hidden);
 doc.addEventListener("pointerdown",e=>{if(!camera.hidden&&!camera.contains(e.target)&&!cameraTrigger.contains(e.target))setCameraOpen(false);});
 doc.addEventListener("keydown",e=>{if(e.key==="Escape"&&!camera.hidden){setCameraOpen(false);cameraTrigger.focus();}});
 const go=(id,fn)=>{el(id).onclick=()=>{menu.close();fn();};};
 go("village-menu-directory",openDirectory);go("village-menu-feed",showFeed);go("adventure-invite",guideToReferral);go("adventure-visit",openVisits);el("adventure-invite").hidden=!!estate||!v012;el("adventure-visit").hidden=!(release==="v015"||stellar)||!!estate;
 el("village-menu-feed").hidden=!!estate;
 el("village-menu-connect").onclick=()=>el("village-connect").click();
 const syncWallet=async()=>{if(trading.state().scope)await trading.sync();else await trading.resume();await refreshGrow();};
 el("adventure-wallet-refresh").onclick=()=>void syncWallet();
 el("adventure-copy-address").onclick=async()=>{const account=trading.state().scope?.account;if(!account)return;try{await doc.defaultView.navigator.clipboard.writeText(account);el("adventure-copy-status").textContent="Address copied.";}catch{el("adventure-copy-status").textContent="Select the address to copy it.";}};
 el("village-menu-wallet-review").onclick=()=>{menu.close();el("village-wallet-hud").click();};
 el("village-camera-turn").onclick=()=>{yaw=(yaw+Math.PI/2)%(2*Math.PI);};
 const zoomButton=el("village-camera-zoom");
 function setZoom(value){zoom=clampCameraZoom(value);zoomButton.setAttribute("aria-pressed",String(Math.abs(zoom-1)>.01));zoomButton.title="Zoom "+Math.round(zoom*100)+"%";}
 zoomButton.onclick=()=>setZoom(nextCameraZoom(zoom));
 el("village-menu-community-open").hidden=!!estate&&release!=="v015";
 el("village-menu-help").href=v012?accountHome:"./world-play.html?realm=full";
 function refresh(){
  const s=trading.state(),g=s.gameplay??{},inv=s.data?.inventory??s.displayData?.inventory;
  if(guideButton)guideButton.hidden=!v012||(!estate&&!guideRole());
  wardrobe.sync({scope:s.scope,height:s.data?.height,busy:s.busy,pending:!!s.pending});
  const identityAccount=s.scope?.account??s.appearanceScope?.account,ownProfile=p=>identityAccount&&p?.account===identityAccount?p:null;
  const liveProfile=ownProfile(s.data),profile=liveProfile??ownProfile(s.lastKnownProfile),character=s.character??profile?.character,role=profile?.inventory?.claimed?profile.inventory.role:null;
  el("village-menu-name").textContent=character?.username??"Your character";
  el("village-menu-role").textContent=(role??(identityAccount?"Profession unavailable":"Connect wallet"))+" · "+(estate?(role&&role!==estate.role?"Visiting ":"")+estate.title:"Public Village");
  el("village-profile-name").textContent=character?.username??"Your character";
  el("village-profile-role").textContent=role??"Profession not selected";
  const avatar=el("village-menu-avatar"),characterArt=el("adventure-character-art");
  const gender=character?.gender;
  if(menu.open){
   const ready=!!gender&&!!drawPortrait?.(avatar,gender);
   avatar.hidden=!ready;el("village-menu-avatar-placeholder").hidden=ready;
   if(menuPage==="character"){const shown=!!gender&&!!drawPortrait?.(characterArt,gender);characterArt.hidden=!shown;el("adventure-character-placeholder").hidden=shown;el("adventure-character-caption").hidden=!shown;}
  }
  for(const row of el("adventure-needs").querySelectorAll("[data-need]")){const n=profile?.needs?.[row.dataset.need],meter=row.querySelector("meter"),known=Number.isFinite(n)&&n>=0&&n<=100;meter.hidden=!known;if(known)meter.value=n;row.querySelector("strong").textContent=known?n+"/100":"—";}
  if(menuPage==="inventory")inventoryView.render(profile,{stale:!liveProfile&&!!profile});
  if(growAccount!==(s.scope?.account??null)){growRequest++;growAccount=null;showGrow("—");if(menu.open&&s.scope)void refreshGrow();}
  const text=!liveProfile&&profile?"Last synced data":s.scope?(s.busy?"Working…":s.pending?"Review pending transaction":inv?.claimed?"Wallet connected":"Claim or sync your farm"):"Wallet not connected";
  el("village-menu-wallet-status").textContent=text;el("adventure-wallet-state").textContent=text;el("adventure-wallet-refresh").disabled=!!s.busy||!!s.pending;el("adventure-copy-address").disabled=!s.scope;
  const account=el("village-menu-account");account.textContent=s.scope?s.scope.account.slice(0,10)+"…"+s.scope.account.slice(-6):"Not connected";account.title=s.scope?.account??"";
  el("village-menu-wallet-status").dataset.connected=String(!!s.scope&&!s.pending&&!s.busy);
  el("village-wallet-details").hidden=false;
  el("village-menu-connect").hidden=!!s.scope;el("village-menu-connect").disabled=!!s.busy||!!s.pending;
  el("village-menu-wallet-review").hidden=!s.pending;
  el("village-menu-coins").textContent=profile?.inventory?.claimed?String(profile.inventory.coins):"—";el("adventure-wallet-coin").textContent=el("village-menu-coins").textContent;
  const identity=estateHudState(s,estate?.role);professionBadge.hidden=!full||!identity.role;professionBadge.textContent=identity.role??"";professionBadge.title=identity.stale?"Last verified profession":"Your profession";
  if(estate){const hud=identity;renderResourceMetrics(resourceCells,hud.metrics);resources.title=hud.stale?"Last verified profession. Balances unavailable.":hud.role?hud.role+" inventory":identityAccount?"Waiting for player profile":"Connect your wallet to view your inventory";resources.setAttribute("aria-label",resources.title);}
  const trigger=el("village-session-toggle");trigger.dataset.active=String(!!g.active);trigger.setAttribute("aria-label",g.active?"Auto-sign active":"Auto-sign");
  el("village-session-connect").hidden=!!s.scope;
  el("village-session-connect").disabled=!!s.busy||!!s.pending;
  // Session feedback is rendered by the signed controller, never copied from bag status.
 }
 el("village-session-connect").onclick=()=>void trading.connect(true);
 return {refresh,rotateCamera(delta,vertical=0){yaw=(yaw+delta+Math.PI*2)%(Math.PI*2);pitch=clampCameraPitch(pitch+vertical);},zoomCamera(factor){setZoom(zoom*factor);},bindPortrait(fn){drawPortrait=fn;if(menu.open)refresh();},updateQuestHint,dialogsOpen:()=>menu.open||session.open,camera:indoors=>({...cameraSettings(yaw,zoom,indoors),pitch:indoors?0:pitch}),graphicsHost:full?el("village-graphics-host"):doc.body};
}
