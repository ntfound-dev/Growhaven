import {worldBag} from "./chain/world-farm.mjs";

export function farmHudInventory(session, fullMode) {
 const display = fullMode ? session?.displayProfile : null;
 const shown = (session?.pending ? display?.snapshot : null)
  ?? session?.snapshot ?? display?.snapshot;
 const bag = fullMode
  ? worldBag((session?.pending ? display : session?.profile) ?? display)
  : null;
 return {shown, bag};
}

export function installFarmShortcuts(doc, openBag) {
 const bag = doc.querySelector(".valley-hud .stats");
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

// Styles travel with the DOM changes, so a cached external stylesheet cannot break the dock.
export const farmDockCSS=`
body.full-world #farm-hud-dock{display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-auto-rows:auto;gap:5px!important;align-items:start!important;align-content:start;pointer-events:none;overflow:visible}
#farm-hud-dock>.hud{grid-column:1!important;grid-row:1!important;min-width:0}
#farm-hud-dock>.valley-status{display:none!important}
#farm-hud-dock>#farm-top-tools{grid-column:1!important;grid-row:2!important;display:flex!important;align-items:center;justify-content:space-between;gap:6px;min-width:0;pointer-events:none;position:relative;z-index:2}
#farm-hud-dock #farm-menu-toggle{appearance:none;display:flex!important;align-items:center;gap:6px;height:40px;min-height:40px;padding:0 10px;border:1px solid #d7c9ae66;border-radius:10px;background:#343e32ed;color:#fff8e8;font:650 11px/1 system-ui,sans-serif;white-space:nowrap;pointer-events:auto;touch-action:manipulation}
#farm-hud-dock #farm-menu-toggle svg{width:17px;height:17px;flex:none}
#farm-hud-dock #farm-camera-dock{position:static!important;inset:auto!important;transform:none!important;display:flex!important;flex-direction:row!important;align-items:center;gap:4px;pointer-events:none;z-index:auto;min-width:0}
#farm-camera-dock>button{width:40px!important;height:40px!important;min-width:40px;min-height:40px;border-radius:10px!important;background:#343e32ed!important;border:1px solid #d7c9ae66!important;color:#fff8e8;pointer-events:auto;touch-action:manipulation}
#farm-camera-dock>button svg{width:17px;height:17px}
 #farm-top-navigation>#graphics-menu{position:relative!important;inset:auto!important;max-width:100%!important;min-width:0!important;align-self:flex-start!important;background:#343e32ed;border:1px solid #d7c9ae66;border-radius:10px;pointer-events:auto}
#farm-top-navigation>#graphics-menu>summary{min-height:38px!important;height:38px;padding:0 8px!important;white-space:nowrap;justify-content:center;touch-action:manipulation}
#farm-top-navigation>#graphics-menu[open]{width:min(230px,100%);max-height:min(42dvh,250px)!important;overflow:auto!important}
#farm-top-navigation>#graphics-menu .graphics-content{position:static!important;width:100%;max-height:35dvh;overflow:auto}
#farm-top-navigation>#graphics-menu>summary{font:650 11px/1.1 system-ui;min-height:40px!important}
#farm-top-navigation>#graphics-menu:not([open])>.graphics-content{display:none!important}
#farm-hud-dock>#farm-top-navigation{grid-column:1!important;grid-row:3!important;display:flex!important;align-items:flex-start;justify-content:flex-start;gap:5px;flex-wrap:wrap;min-width:0;pointer-events:none;position:relative;z-index:1}
#farm-hud-dock>#farm-top-navigation[hidden]{display:none!important}
#farm-top-navigation>.mode{position:static!important;display:flex!important;width:auto!important;max-width:100%;min-width:0;min-height:0!important;margin:0!important;padding:2px!important;justify-content:flex-start!important;align-items:center;flex-wrap:wrap!important;gap:3px;background:#343e32ed!important;border:1px solid #d7c9ae66!important;border-radius:10px;pointer-events:auto}
#farm-top-navigation>.mode>button:not([hidden]){flex:0 0 auto!important;min-width:0;min-height:36px!important;padding:4px 8px!important;font:650 11px/1.1 system-ui!important;white-space:nowrap!important}
#farm-top-navigation>.mode>button[hidden]{display:none!important}
#farm-top-navigation>#chain-world-panel{position:relative!important;inset:auto!important;grid-column:auto!important;grid-row:auto!important;justify-self:auto!important;margin:0!important;pointer-events:auto}
#farm-top-navigation>#chain-world-panel:not([open]){width:auto!important;height:42px!important;min-width:0!important;padding:0 9px!important;background:#343e32ed!important;border:1px solid #d7c9ae66!important;border-radius:10px}
#farm-top-navigation>#chain-world-panel[open]{width:min(280px,100%)!important;max-height:min(40dvh,260px)!important}
#farm-hud-dock>#notice{grid-column:1!important;grid-row:4!important;justify-self:start;max-width:min(100%,360px);pointer-events:none}
@media(max-width:350px){#farm-hud-dock #farm-menu-toggle{padding:0 7px;gap:4px}#farm-top-navigation>#graphics-menu>summary{padding:0 6px!important}#farm-top-navigation>.mode>button:not([hidden]){font-size:10px!important;padding:4px 6px!important}}
`;
// Move existing controls, rather than creating duplicate wallet/graphics handlers.
export function installCollapsibleHud(doc){
 const hud=doc.querySelector(".valley-hud"),mode=hud.querySelector(".mode"),wallet=doc.getElementById("chain-world-panel"),camera=doc.querySelector(".camera-tools"),graphics=doc.getElementById("graphics-menu");
 const tools=doc.createElement("div"),nav=doc.createElement("div"),toggle=doc.createElement("button");
 hud.id="farm-hud-dock";tools.id="farm-top-tools";tools.className="farm-top-tools";camera.id="farm-camera-dock";nav.className="farm-top-navigation";nav.id="farm-top-navigation";
 const style=doc.createElement("style");style.id="farm-dock-layout";style.textContent=farmDockCSS;doc.head.append(style);
 toggle.type="button";toggle.id="farm-menu-toggle";toggle.className="farm-menu-toggle";toggle.setAttribute("aria-controls",nav.id);
 const icon=doc.createElement("span");icon.setAttribute("aria-hidden","true");icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';const label=doc.createElement("span");toggle.append(icon,label);
 tools.append(toggle,camera);nav.append(mode,wallet);if(graphics)nav.append(graphics);hud.querySelector(".hud").after(tools,nav);
 function setExpanded(expanded){
  nav.hidden=!expanded;toggle.setAttribute("aria-expanded",String(expanded));label.textContent=expanded?"Hide menu":"Menu";
  if(!expanded){wallet.open=false;if(graphics)graphics.open=false;}
 }
 toggle.addEventListener("click",event=>{setExpanded(nav.hidden);if(event?.detail>0)doc.querySelector("#world canvas")?.focus();});
 // Never hide a recovery or claim action that needs the player's attention.
 return {setExpanded, revealAttention:()=>{if(nav.hidden)setExpanded(true);}};
}
