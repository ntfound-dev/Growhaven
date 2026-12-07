import {worldBag} from "./chain/world-farm.mjs";
import {marketArt} from "./assets/market-art.mjs?v=resource25";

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
  const image=doc.createElement("img");image.className="hud-resource-art";image.alt="";image.setAttribute("aria-hidden","true");image.src=marketArt(item);previous.replaceWith(image);
 }
}
export function installFarmShortcuts(doc, openBag) {
 const bag = doc.querySelector(".valley-hud .stats");
 installFarmResourceArt(doc,bag);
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
#farm-camera-dock>button,#farm-camera-dock #farm-camera-actions>button{display:grid;place-items:center;flex:none;width:32px!important;height:32px!important;min-width:32px;min-height:32px;padding:0!important;border-radius:8px!important;background:#343e32ed!important;border:1px solid #d7c9ae66!important;color:#fff8e8;pointer-events:auto;touch-action:manipulation}
#farm-camera-dock button svg{width:16px;height:16px}
#farm-camera-dock #farm-camera-actions{display:flex;align-items:center;gap:4px;pointer-events:none}
#farm-camera-dock #farm-camera-actions[hidden]{display:none!important}
#farm-camera-dock #farm-camera-toggle[aria-expanded=true]{background:#53634a!important;border-color:#d7c9ae99!important}
#farm-camera-dock button:focus-visible{outline:2px solid #e8cc8c;outline-offset:2px}
#farm-camera-dock>#gameplay-session-open[hidden],#farm-camera-dock>#gameplay-session-reason{display:none!important}
#farm-camera-dock>#gameplay-session-open:not([hidden]){position:relative;font-size:0!important;line-height:0!important;overflow:hidden}
#farm-camera-dock>#gameplay-session-open::before{content:"";display:block;width:17px;height:17px;background:currentColor;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' d='M13 2 4 14h7l-1 8 10-12h-8z'/%3E%3C/svg%3E") center/contain no-repeat}
#farm-camera-dock>#gameplay-session-open[data-session-state="active"]{color:#d8f1a9!important;background:#315e46!important;border-color:#a9c98a!important}
#farm-camera-dock>#gameplay-session-open[data-session-state="review"],#farm-camera-dock>#gameplay-session-open[data-session-state="expired"]{color:#efce91!important}
#farm-camera-dock>#gameplay-session-open:disabled{opacity:.5;cursor:not-allowed}

/* A single navigation surface; the existing menu controls are its segments. */
#farm-hud-dock>#farm-top-navigation{grid-column:1!important;grid-row:3!important;display:flex!important;align-items:stretch;justify-content:flex-start;justify-self:start;gap:0;flex-wrap:wrap;width:fit-content;max-width:100%;min-width:0;padding:1px;background:#343e32ed;border:1px solid #d7c9ae66;border-radius:8px;box-shadow:0 2px 8px #182c2426;pointer-events:auto;position:relative;z-index:1}
#farm-hud-dock>#farm-top-navigation[hidden]{display:none!important}
#farm-top-navigation>.mode{position:static!important;display:contents!important}
#farm-top-navigation>.mode>button:not([hidden]){flex:1 0 auto!important;min-width:0;min-height:32px!important;margin:0!important;padding:2px 7px!important;font:600 11px/1.15 system-ui!important;white-space:nowrap!important;background:transparent!important;border:0!important;border-radius:6px!important;box-shadow:none!important;color:#fff8e8}
#farm-top-navigation>.mode>#full-hud-action:not([hidden]){background:#ffffff12!important}
#farm-top-navigation>.mode>button[hidden]{display:none!important}
#farm-top-navigation>#graphics-menu,#farm-top-navigation>#chain-world-panel{position:static!important;inset:auto!important;grid-column:auto!important;grid-row:auto!important;justify-self:auto!important;align-self:stretch!important;flex:1 0 auto;box-sizing:border-box;margin:0!important;width:auto!important;height:32px!important;min-width:0!important;max-width:100%!important;max-height:none!important;overflow:visible!important;padding:0!important;background:transparent!important;border:0!important;border-radius:6px!important;box-shadow:none;pointer-events:auto}
#farm-top-navigation>#graphics-menu>summary,#farm-top-navigation>#chain-world-panel>summary{box-sizing:border-box;min-height:32px!important;height:32px!important;padding:0 7px!important;gap:5px;white-space:nowrap;justify-content:center;font:600 11px/1.15 system-ui;color:#fff8e8;touch-action:manipulation;border-radius:6px}
#farm-top-navigation>.mode>button:not(:disabled):hover,#farm-top-navigation>details>summary:hover,#farm-top-navigation>details[open]>summary{background:#ffffff18!important}
#farm-top-navigation>details>summary:focus-visible{outline:2px solid #e8cc8c;outline-offset:-2px}
#farm-top-navigation>#chain-world-panel>summary::after,#farm-top-navigation>#graphics-menu>summary::after{content:none!important;display:none!important}
#farm-top-navigation>#graphics-menu>summary>svg,#farm-top-navigation>#graphics-menu>summary>.graphics-icon,#farm-top-navigation>#graphics-menu>summary>span[aria-hidden="true"]{display:none!important}
#farm-top-navigation>#graphics-menu[open]>.graphics-content{position:absolute!important;right:0;top:calc(100% + 5px);z-index:5;box-sizing:border-box;display:grid;gap:7px;width:min(192px,100%);max-height:min(40dvh,210px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;padding:8px;margin:0;background:#fbf8f0;color:#493a2c;border:1px solid #dcd3c4;border-radius:10px;box-shadow:0 8px 24px #17251d44;pointer-events:auto}
#farm-top-navigation #graphics-menu .graphics-label{color:#78644b;font:650 10px/1.25 system-ui;letter-spacing:.02em}
#farm-top-navigation #graphics-quality{gap:4px}
#farm-top-navigation #graphics-quality button{min-height:32px!important;padding:4px 6px!important;border:1px solid #dfd2be;background:#f2e9db;color:#493a2c;border-radius:7px;font:650 11px/1.2 system-ui}
#farm-top-navigation #graphics-quality button[aria-pressed=true]{background:#876644;color:#fff;border-color:#876644}
#farm-top-navigation #graphics-quality button:focus-visible{outline:2px solid #a77c4c;outline-offset:1px}
#farm-top-navigation #graphics-menu .graphics-diagnostics{border-top:1px solid #e7ddcf;gap:3px}
#farm-top-navigation #graphics-menu .graphics-diagnostics>summary{min-height:26px;padding:4px 1px;border:0;color:#78644b;font:600 10px/1.3 system-ui;justify-content:space-between!important}
#farm-top-navigation #graphics-menu .graphics-diagnostics>summary::after{content:"+";font-size:13px}
#farm-top-navigation #graphics-menu .graphics-diagnostics[open]>summary::after{content:"−"}
#farm-top-navigation #graphics-menu .graphics-diagnostics:not([open])>small{display:none!important}
#farm-top-navigation #graphics-menu .graphics-diagnostics>small{color:#78644b;font:500 10px/1.35 system-ui;padding:2px 1px}

#farm-top-navigation>#graphics-menu:not([open])>.graphics-content{display:none!important}
#farm-top-navigation>#chain-world-panel:not([open])>#wallet-popover{display:none!important}
#farm-top-navigation>#chain-world-panel[open]>#wallet-popover{position:absolute;left:0;top:calc(100% + 5px);z-index:5;display:grid;grid-template-columns:minmax(0,1fr);gap:6px;width:min(232px,100%);max-height:min(42dvh,230px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;padding:9px;margin:0;background:#fbf8f0;color:#493a2c;border:1px solid #dcd3c4;border-radius:12px;box-shadow:0 8px 24px #17251d44;pointer-events:auto}
#wallet-popover #chain-account{display:block;padding:7px 8px;background:#fffdf8;border:1px solid #e5dbcd;border-radius:8px;color:#493a2c;font:650 11px/1.25 system-ui;overflow-wrap:anywhere}
#wallet-popover #chain-account::before{content:"ADENA · ONYX TESTNET";display:block;margin-bottom:3px;color:#8a7459;font:650 9px/1.2 system-ui;letter-spacing:.06em}
#wallet-popover #farm-scope-note,#wallet-popover #world-needs{display:none!important}
#wallet-popover .wallet-balance-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin:0}
#wallet-popover .wallet-balance-row>div{display:flex;flex-wrap:wrap;gap:4px;margin:0;justify-content:flex-end;flex:1 1 auto}
#wallet-popover #wallet-coin-balance:not([hidden]){display:flex;align-items:baseline;gap:5px;color:#6e5e4b;font:600 10px/1.2 system-ui}
#wallet-popover #wallet-coin-balance b{font:750 15px/1.1 system-ui;color:#493a2c}
#farm-top-navigation #wallet-popover button{min-height:36px!important;padding:5px 8px!important;color:#493a2c;background:#f2e9db;border:1px solid #dfd2be;border-radius:8px;font:650 11px/1.2 system-ui;text-align:center;touch-action:manipulation}
#farm-top-navigation #wallet-popover button[hidden],#farm-top-navigation #wallet-popover small[hidden],#farm-top-navigation #wallet-popover a[hidden],#wallet-popover #wallet-more-content[hidden]{display:none!important}
#farm-top-navigation #wallet-popover button:not([hidden]):disabled{display:block;opacity:.55;cursor:not-allowed}
#farm-top-navigation #wallet-popover #chain-claim:not([hidden]),#farm-top-navigation #wallet-popover #chain-check:not([hidden]){background:#876644;color:#fff}
#wallet-popover #gameplay-session-reason:not([hidden]),#wallet-popover #chain-hash:not([hidden]){color:#8a5e3f;background:#f7efe2;border-radius:7px;padding:6px 8px;font:500 10px/1.3 system-ui;overflow-wrap:anywhere}
#farm-top-navigation #wallet-popover #wallet-more{display:flex;justify-content:space-between;align-items:center;min-height:32px!important;background:transparent;border:0;padding:2px 3px!important;color:#78644b}
#wallet-more::after{content:"+";font-size:14px}#wallet-more[aria-expanded=true]::after{content:"−"}
#wallet-popover #wallet-more-content:not([hidden]){display:grid;gap:4px;margin:0;padding-top:3px;border-top:1px solid #e7ddcf}
#farm-top-navigation #wallet-popover a:not([hidden]){min-height:32px;color:#876644;font:600 11px/1.3 system-ui;text-decoration:none;padding:4px 2px}
#farm-top-navigation #wallet-popover #chain-review-link:not([hidden]){background:#f2e0bd;color:#654425;padding:8px;border-radius:8px}
#farm-hud-dock>#notice{grid-column:1!important;grid-row:4!important;justify-self:start;max-width:min(100%,360px);pointer-events:none}
@media(max-width:350px){#farm-hud-dock #farm-menu-toggle{padding:0 7px;gap:4px}#farm-top-navigation>details>summary{padding:0 6px!important;font-size:10px!important}#farm-top-navigation>.mode>button:not([hidden]){font-size:10px!important;padding:2px 6px!important}}
`;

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
 const style=doc.createElement("style");style.id="farm-dock-layout";style.textContent=farmDockCSS;doc.head.append(style);
 toggle.type="button";toggle.id="farm-menu-toggle";toggle.className="farm-menu-toggle";toggle.setAttribute("aria-controls",nav.id);
 const icon=doc.createElement("span");icon.setAttribute("aria-hidden","true");icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';const label=doc.createElement("span");toggle.append(icon,label);
 tools.append(toggle,camera);nav.append(mode,wallet);if(graphics)nav.append(graphics);hud.querySelector(".hud").after(tools,nav);
 // Move the same trigger, not a proxy that might accidentally bypass its disabled state.
 const session=Array.from(wallet.children).find(node=>node.id==="gameplay-session-open");
 const reason=Array.from(wallet.children).find(node=>node.id==="gameplay-session-reason");
 const resetWallet=installWalletPopover(doc,wallet);
 installCameraDisclosure(doc,camera);
 if(session){camera.append(session);if(reason)camera.append(reason);}

 function setExpanded(expanded){
  nav.hidden=!expanded;toggle.setAttribute("aria-expanded",String(expanded));label.textContent=expanded?"Hide menu":"Menu";
  if(!expanded){wallet.open=false;resetWallet();if(graphics)graphics.open=false;}
 }
 toggle.addEventListener("click",event=>{setExpanded(nav.hidden);if(event?.detail>0)doc.querySelector("#world canvas")?.focus();});
 wallet.addEventListener("toggle",()=>{if(wallet.open&&graphics?.open)graphics.open=false;});
 graphics?.addEventListener("toggle",()=>{if(graphics.open&&wallet.open)wallet.open=false;if(!graphics.open){const details=graphics.querySelector?.(".graphics-diagnostics");if(details)details.open=false;}});
 // Never hide a recovery or claim action that needs the player's attention.
 return {setExpanded, revealAttention:()=>{if(nav.hidden)setExpanded(true);}};
}
