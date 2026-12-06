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

// Move existing controls, rather than creating duplicate wallet/graphics handlers.
export function installCollapsibleHud(doc){
 const hud=doc.querySelector(".valley-hud"),mode=hud.querySelector(".mode"),wallet=doc.getElementById("chain-world-panel"),camera=doc.querySelector(".camera-tools");
 const tools=doc.createElement("div"),nav=doc.createElement("div"),toggle=doc.createElement("button");
 tools.className="farm-top-tools";nav.className="farm-top-navigation";nav.id="farm-top-navigation";
 toggle.type="button";toggle.id="farm-menu-toggle";toggle.className="farm-menu-toggle";toggle.setAttribute("aria-controls",nav.id);
 const icon=doc.createElement("span");icon.setAttribute("aria-hidden","true");icon.textContent="☰";const label=doc.createElement("span");toggle.append(icon,label);
 tools.append(toggle,camera);nav.append(mode,wallet);hud.querySelector(".hud").after(tools,nav);
 function setExpanded(expanded){
  nav.hidden=!expanded;toggle.setAttribute("aria-expanded",String(expanded));label.textContent=expanded?"Hide menu":"Menu";
  if(!expanded)wallet.open=false;
 }
 toggle.addEventListener("click",()=>setExpanded(nav.hidden));
 // Never hide a recovery or claim action that needs the player's attention.
 return {setExpanded, revealAttention:()=>{if(nav.hidden)setExpanded(true);}};
}
