import {worldBag} from "../chain/world-farm.mjs";
import {marketArt} from "../market/market-art.mjs?v=resource25";
import {farmResources,renderResourceMetrics} from "../world/profession-resources.mjs";

export function updateFarmResourceHud(doc,workspace,shown,bag){
 renderResourceMetrics(doc.querySelectorAll(".valley-hud .stats .stat"),farmResources(workspace,shown,bag));
}

export function farmHudInventory(session, fullMode) {
 const display = fullMode ? session?.displayProfile : null;
 const shown = (session?.pending ? display?.snapshot : null)
  ?? session?.snapshot ?? display?.snapshot;
 const bag = fullMode
  ? worldBag((session?.pending ? display : session?.profile) ?? display)
  : null;
 return {shown, bag};
}

export function installFarmResourceArt(doc, bag) {
 for(const [kind,item] of [["gold","coins"],["seed","seed"],["crop","wheat"]]){
  const previous=bag.querySelector(".stat."+kind+" svg");
  if(!previous)continue;
  const image=doc.createElement("img");image.className="hud-resource-art";image.alt="";image.setAttribute("aria-hidden","true");image.dataset.hudArt=item;image.src=marketArt(item);previous.replaceWith(image);
 }
}
// Both HUD sides use the same visibility preference and keyboard-accessible control.
export function installHudVisibility(doc,toggle,{key,targets,label,onChange}){
 const win=doc.defaultView;
 toggle.type="button";
 toggle.setAttribute("aria-controls",targets.map(target=>target.id).join(" "));
 toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
 let expanded=false;
 try{expanded=win?.localStorage.getItem(key)==="open";}catch{}
 function setExpanded(value,remember=false){
  expanded=value;
  for(const target of targets)target.hidden=!value;
  toggle.setAttribute("aria-expanded",String(value));
  const description=(value?"Hide ":"Show ")+label;
  toggle.setAttribute("aria-label",description);toggle.title=description;
  if(remember){try{win?.localStorage.setItem(key,value?"open":"closed");}catch{}}
  onChange?.(value);
 }
 setExpanded(expanded);
 toggle.addEventListener("click",()=>setExpanded(!expanded,true));
 return {setExpanded};
}

export function installResourceDisclosure(doc,bag){
 const camera=doc.querySelector(".camera-tools");
 const group=doc.createElement("div"),toggle=doc.createElement("button");
 group.className="farm-resource-group";bag.id="farm-resource-readout";
 toggle.id="farm-resource-toggle";toggle.className="farm-hud-disclosure";
 if(camera)camera.id="farm-camera-dock";
 bag.before(group);group.append(bag,toggle);
 return installHudVisibility(doc,toggle,{key:"growhaven-farm-resources-v1",targets:camera?[bag,camera]:[bag],label:"resources and game tools"});
}

function installLocationDisclosure(doc,brand,menu,closeMenu){
 const group=doc.createElement("div"),toggle=doc.createElement("button");
 group.className="farm-location-group";brand.id="farm-location-readout";
 toggle.id="farm-location-toggle";toggle.className="farm-hud-disclosure";
 brand.before(group);group.append(toggle,brand);
 return installHudVisibility(doc,toggle,{key:"growhaven-farm-location-v1",targets:[brand,menu],label:"location and menu",onChange:visible=>{if(!visible)closeMenu();}});
}
export function installFarmShortcuts(doc, openBag) {
 const bag = doc.querySelector(".valley-hud .stats");
 installFarmResourceArt(doc,bag);
 installResourceDisclosure(doc,bag);
 bag.setAttribute("role", "button");
 bag.tabIndex = 0;
 bag.setAttribute("aria-label", "Open shared bag");
 bag.addEventListener("click", openBag);
 bag.addEventListener("keydown", event => {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  event.stopPropagation();
  openBag();
 });
 const objective = doc.querySelector(".valley-status .quest");
 doc.querySelector(".journal-header").after(objective);
 doc.getElementById("chain-world-panel").append(doc.getElementById("chain-switch"));
}



// Reuse the existing buttons, IDs and transaction listeners; only change layout.
export function installWalletPopover(doc,wallet){
 const content=Array.from(wallet.children).filter(node=>node.tagName!=="SUMMARY");
 const body=doc.createElement("div");body.id="wallet-popover";
 const balanceRow=doc.createElement("div");balanceRow.className="wallet-balance-row";
 const more=doc.createElement("button");more.id="wallet-more";more.type="button";more.textContent="More options";more.setAttribute("aria-controls","wallet-more-content");more.setAttribute("aria-expanded","false");
 const extra=doc.createElement("div");extra.id="wallet-more-content";extra.hidden=true;
 const extraIds=new Set(["world-open-panel","world-actions-link","chain-switch"]);
 const balance=content.find(el=>el.id==="wallet-coin-balance"),actions=content.find(el=>el.tagName==="DIV");
 for(const el of content){
  if(extraIds.has(el.id))extra.append(el);
  else if(el!==balance&&el!==actions)body.append(el);
 }
 if(balance)balanceRow.append(balance);
 if(actions)balanceRow.append(actions);
 const account=content.find(el=>el.id==="chain-account");
 if(account)account.after(balanceRow);else body.append(balanceRow);
 body.append(more,extra);wallet.append(body);
 const reset=()=>{extra.hidden=true;more.setAttribute("aria-expanded","false");};
 more.addEventListener("click",()=>{extra.hidden=!extra.hidden;more.setAttribute("aria-expanded",String(!extra.hidden));});
 wallet.addEventListener("toggle",()=>{if(!wallet.open)reset();});
 return reset;
}

// Keep camera controls independent from the main menu and retain the game's handlers.
export function installCameraDisclosure(doc,camera){
 const actions=doc.createElement("div"),button=doc.createElement("button");
 actions.id="farm-camera-actions";
 button.id="farm-camera-toggle";button.type="button";button.title="Camera controls";
 button.setAttribute("aria-label","Camera controls");button.setAttribute("aria-controls",actions.id);
 button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h4l2-3h4l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/></svg>';
 for(const node of Array.from(camera.children))if(node.id==="turn"||node.id==="zoom")actions.append(node);
 camera.append(actions,button);
 const setOpen=open=>{actions.hidden=!open;button.setAttribute("aria-expanded",String(open));};
 setOpen(false);
 button.addEventListener("click",()=>setOpen(actions.hidden));
 doc.addEventListener?.("pointerdown",event=>{if(!actions.hidden&&!camera.contains(event.target))setOpen(false);});
 doc.addEventListener?.("keydown",event=>{if(event.key==="Escape"&&!actions.hidden){const focusInside=camera.contains(doc.activeElement);setOpen(false);if(focusInside)button.focus();}});
 return {setOpen};
}

// Move existing controls, rather than creating duplicate wallet/graphics handlers.
export function installCollapsibleHud(doc){
 const hud=doc.querySelector(".valley-hud"),mode=hud.querySelector(".mode"),wallet=doc.getElementById("chain-world-panel"),camera=doc.querySelector(".camera-tools"),graphics=doc.getElementById("graphics-menu");
 const tools=doc.createElement("div"),nav=doc.createElement("div"),toggle=doc.createElement("button");
 hud.id="farm-hud-dock";tools.id="farm-top-tools";tools.className="farm-top-tools";camera.id="farm-camera-dock";nav.className="farm-top-navigation";nav.id="farm-top-navigation";
 toggle.type="button";toggle.id="farm-menu-toggle";toggle.className="farm-menu-toggle";toggle.setAttribute("aria-controls",nav.id);
 const icon=doc.createElement("span");icon.setAttribute("aria-hidden","true");icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';const label=doc.createElement("span");toggle.append(icon,label);
 tools.append(toggle,camera);nav.append(mode,wallet);if(graphics)nav.append(graphics);hud.querySelector(".hud").after(tools,nav);
 // Move the same trigger, not a proxy that might accidentally bypass its disabled state.
 const session=Array.from(wallet.children).find(node=>node.id==="gameplay-session-open");
 const reason=Array.from(wallet.children).find(node=>node.id==="gameplay-session-reason");
 const resetWallet=installWalletPopover(doc,wallet);
 installCameraDisclosure(doc,camera);
 if(session){camera.append(session);if(reason)camera.append(reason);}

 let locationDisclosure;
 function setExpanded(expanded){
  if(expanded)locationDisclosure?.setExpanded(true);
  nav.hidden=!expanded;toggle.setAttribute("aria-expanded",String(expanded));label.textContent=expanded?"Hide menu":"Menu";
  if(!expanded){wallet.open=false;resetWallet();if(graphics)graphics.open=false;}
 }
 toggle.addEventListener("click",event=>{setExpanded(nav.hidden);if(event?.detail>0)doc.querySelector("#world canvas")?.focus();});
 wallet.addEventListener("toggle",()=>{if(wallet.open&&graphics?.open)graphics.open=false;});
 graphics?.addEventListener("toggle",()=>{if(graphics.open&&wallet.open)wallet.open=false;if(!graphics.open){const details=graphics.querySelector?.(".graphics-diagnostics");if(details)details.open=false;}});
 setExpanded(false);
 const brand=hud.querySelector(".hud").querySelector?.(".brand");
 if(brand)locationDisclosure=installLocationDisclosure(doc,brand,toggle,()=>setExpanded(false));
 // Never hide a recovery or claim action that needs the player's attention.
 return {setExpanded, revealAttention:()=>{if(nav.hidden)setExpanded(true);}};
}
