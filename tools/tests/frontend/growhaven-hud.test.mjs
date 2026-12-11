import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../../../app/play.html",import.meta.url),"utf8");
const css=readFileSync(new URL("../../../app/styles/style.css",import.meta.url),"utf8");
test("shared valley HUD preserves live and local controls without duplicate IDs",()=>{
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length);
 for(const id of ["coins","seeds","harvest","quest","chain-mode-label","chain-switch","chain-world-panel","chain-check","chain-summary","chain-review-link","chain-hash","chain-claim","chain-refresh","world-open-panel","basket-toggle","carry-count","nature-count","poultry-count","meal-status","water-count","water-meter","build-toggle","build-panel","action","pad","knob"])assert.ok(ids.includes(id),id);
 assert.match(html,/<details class="farm-satchel">/);
 assert.match(html,/<details id="chain-world-panel"[^>]* hidden>/);
 assert.match(css,/\.onyx-world \.valley-tools\{display:none\}/);
 assert.match(css,/\.valley-hud \.chain-world-panel\{position:static/);
 for(const id of ["coins","seeds","harvest"])assert.ok(html.includes('<b id="'+id+'">—</b>'));
});

test("World Full wallet is an opt-in compact disclosure with a primary recovery shortcut",()=>{const game=readFileSync(new URL("../../../app/pages/game.mjs",import.meta.url),"utf8");assert.match(html,/id="full-hud-action"[^>]*hidden disabled/);assert.match(game,/\.open=!fullMode/);assert.match(game,/s\.pending\?\.state==="request"\)\{clearInput\(\)/);assert.match(game,/full-recovery-dialog"\)\.showModal\(\)/);assert.doesNotMatch(game,/revealAttention/);assert.match(game,/setAttention\(true\)/);});

test("Full toast stays in the top HUD and unavailable interaction does not occupy the scene",()=>{const game=readFileSync(new URL("../../../app/pages/game.mjs",import.meta.url),"utf8");assert.match(game,/\.append\(\$\("notice"\)\)/);assert.match(game,/\$\("actions"\)\.hidden=!a/);const dock=readFileSync(new URL("../../../app/styles/farm-dock-ui.css",import.meta.url),"utf8");const player=readFileSync(new URL("../../../app/styles/player-ui.css",import.meta.url),"utf8");assert.match(dock,/body\.full-world #farm-hud-dock>#notice\{\s*position:static/);assert.doesNotMatch(css,/\.full-world[^{}]*#notice/);assert.doesNotMatch(player,/#notice/);assert.match(html,/id="full-recovery-confirm"/);});

test("Basket crop geometry receives a numeric radius and explicit color",()=>{const game=readFileSync(new URL("../../../app/pages/game.mjs",import.meta.url),"utf8");assert.ok(game.includes("ball(basket,(i%3-1)*.15,.34+Math.floor(i/3)*.065,-.04,.085,CROPS[id].color)"));});

test("Gameplay HUD uses themed green controls and suppresses empty seed selection",()=>{
 const player=readFileSync(new URL("../../../app/styles/player-ui.css",import.meta.url),"utf8");
 const palette=readFileSync(new URL("../../../app/styles/palette.css",import.meta.url),"utf8");
 const graphics=readFileSync(new URL("../../../app/ui/graphics.mjs",import.meta.url),"utf8");
 const game=readFileSync(new URL("../../../app/pages/game.mjs",import.meta.url),"utf8");
 assert.match(palette,/--hud-control: #304b3b/);
 assert.match(player,/#full-hud-action\{background:var\(--hud-action\)/);
 assert.match(css,/#commercial-seed\{appearance:none;color-scheme:dark/);
 assert.match(graphics,/data-quality="auto"/);
 assert.doesNotMatch(graphics,/<select/);
 assert.match(player,/#commercial-seed,\.full-world #field-seed-trigger\[hidden\]/);
 assert.match(game,/if\(first\)\{/);
 assert.match(game,/fieldRefillAvailable\(s,bed,now\)/);
});

import {installCollapsibleHud,installCameraDisclosure} from "../../../app/ui/world-hud.mjs";
const farmDockCSS=readFileSync(new URL("../../../app/styles/farm-dock-ui.css",import.meta.url),"utf8")+"\n"+readFileSync(new URL("../../../app/styles/farm-graphics-ui.css",import.meta.url),"utf8");
test("full HUD collapse preserves controls and signals wallet recovery without opening",()=>{
 const node=()=>({children:[],attrs:{},hidden:false,open:false,append(...x){this.children.push(...x)},after(...x){this.children.push(...x)},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){this[k]=fn}});
 const hud=node(),mode=node(),wallet=node(),camera=node(),graphics=node(),header=node(),right=node(),created=[];
 header.querySelector=s=>s===".farm-resource-group"?right:null;
 hud.querySelector=s=>s===".mode"?mode:header;
 const doc={head:node(),querySelector:s=>s===".valley-hud"?hud:camera,getElementById:id=>id==="graphics-menu"?graphics:wallet,createElement:()=>{const n=node();created.push(n);return n;}};
 const api=installCollapsibleHud(doc),[tools,nav,toggle]=created;
 assert.equal(hud.id,"farm-hud-dock");assert.equal(camera.id,"farm-camera-dock");assert.equal(doc.head.children.length,0);assert.match(html,/href="\.\/styles\/farm-dock-ui\.css(?:\?[^"]*)?"/);assert.match(farmDockCSS,/#farm-hud-dock/);assert.deepEqual(nav.children,[mode,wallet,graphics]);assert.equal(tools.children[0],camera);assert.equal(right.children[0],tools);assert.equal(wallet.children[0].id,"wallet-popover");
 assert.equal(nav.hidden,true);assert.equal(toggle.attrs["aria-expanded"],"false");
 api.setExpanded(true);assert.equal(nav.hidden,false);assert.equal(toggle.attrs["aria-expanded"],"true");
 wallet.open=true;graphics.open=true;toggle.click();assert.equal(nav.hidden,true);assert.equal(wallet.open,false);assert.equal(graphics.open,false);
 api.setAttention(true);assert.equal(nav.hidden,true);assert.equal(toggle.attrs["aria-expanded"],"false");assert.equal(toggle.attrs["data-attention"],"true");api.setAttention(false);assert.equal(toggle.attrs["data-attention"],"false");
 graphics.open=true;wallet.open=true;wallet.toggle();assert.equal(graphics.open,false);graphics.open=true;graphics.toggle();assert.equal(wallet.open,false);
});

test("Full farm navigation shares one surface and opens wallet and settings in the adventure dialog",()=>{
 assert.match(farmDockCSS,/#farm-hud-dock>#farm-top-navigation\{[^}]*gap:0;[^}]*background:var\(--paper-wood\)/);
 assert.match(farmDockCSS,/#farm-top-navigation>\.mode\{position:static!important;display:contents!important\}/);
 assert.match(farmDockCSS,/#farm-top-navigation>#graphics-menu,#farm-top-navigation>#chain-world-panel\{[^}]*background:transparent!important;[^}]*border:0!important/);
 const handbook=readFileSync(new URL("../../../app/ui/farm-handbook.mjs",import.meta.url),"utf8");
 assert.match(handbook,/walletPage\.append\(walletBody\)/);assert.match(handbook,/settingsPage\.append\(settings,preferences\)/);assert.match(handbook,/connectionRow\.append/);assert.match(handbook,/dialog\.showModal\(\)/);assert.doesNotMatch(farmDockCSS,/#farm-top-navigation>#graphics-menu\[open\]>\.graphics-content/);
});

test("Farm journal exposes a single navigation level and explicit quest states",()=>{
 const panel=readFileSync(new URL("../../../app/player/world-profile-panel.mjs",import.meta.url),"utf8");
 for(const key of ["overview","fields","settings"])assert.equal([...html.matchAll(new RegExp('data-business-area="'+key+'"',"g"))].length,1);
 assert.doesNotMatch(panel,/nav.className="business-areas"/);
 for(const label of ["Completed","Ready to claim","Requirements not met"])assert.ok(panel.includes(label));
});

test("Player journal groups bag items, shows quest progress and hides technical economy totals",()=>{
 const panel=readFileSync(new URL("../../../app/player/world-profile-panel.mjs",import.meta.url),"utf8");
 const inventory=readFileSync(new URL("../../../app/player/journal-inventory.mjs",import.meta.url),"utf8");
 for(const label of ["Harvest & produce","Materials & tools"])assert.ok(inventory.includes(label),label);
 for(const label of ["field-journal-list","Ready to harvest","Current profession","Your primary profession is locked"])assert.ok(panel.includes(label),label);
 assert.doesNotMatch(panel,/World Coin supply:/);
 assert.match(panel,/createElement\("progress"\)/);
 assert.match(panel,/el\("journal-exchange"\)\.hidden=full;/);
});

test("Player journal exposes only the primary profession management",()=>{
 const panel=readFileSync(new URL("../../../app/player/world-profile-panel.mjs",import.meta.url),"utf8");
 assert.match(panel,/Current profession/);
 assert.doesNotMatch(panel,/"ChangeProfession"/);
 assert.match(panel,/Your primary profession is locked/);
 assert.doesNotMatch(panel,/OpenSecondBusiness|ChangeSecondBusiness|CloseSecondBusiness|second business/i);
});

test("World Full field journal renders read-only physical plots and consistent role emblems",()=>{
 const panel=readFileSync(new URL("../../../app/player/world-profile-panel.mjs",import.meta.url),"utf8");
 const fields=panel.slice(panel.indexOf("function renderFieldJournal"),panel.indexOf("function renderProfessionSettings"));
 assert.doesNotMatch(fields,/submit\(|actCommand\(|createElement\("button"\)/);
 assert.doesNotMatch(panel,/section\("Farm finances"|section\("Equipment & decoration"|section\("Farmer crops"/);
 assert.match(panel,/professionIcon\(b\.primary\)/);
 assert.doesNotMatch(html,/<button data-world-role="[^"]+"[^>]*><img/);
});

test("Valley entry shares animated loading with wallet approval and keeps recovery actionable",()=>{
 const entry=readFileSync(new URL("../../../app/pages/play-entry.mjs",import.meta.url),"utf8");
 const player=readFileSync(new URL("../../../app/styles/entry-ui.css",import.meta.url),"utf8");
 assert.match(html,/id="entry-screen"[^>]*data-state="loading"/);
 assert.match(html,/class="entry-masthead"><img[^>]*growhaven-logo\.webp/);
 assert.match(entry,/showEntry\("wallet",locked\?"Unlock your wallet"/);
 assert.match(entry,/showEntry\("error","Unable to enter the valley"/);
 assert.match(player,/@media\(prefers-reduced-motion:reduce\)/);
 assert.match(player,/\.entry-screen:is\(\[data-state="wallet"\],\[data-state="error"\]\) \.entry-progress\{display:none\}/);
 assert.match(player,/\.entry-screen \.entry-progress span\{[^}]*animation:game-loading-sweep/);
 assert.doesNotMatch(player,/\[data-state="approval"\][^{]*\.entry-progress\s*\{[^}]*display\s*:\s*none/);
 assert.match(entry,/showEntry\(connect\?"approval":"loading"/);
 assert.doesNotMatch(html,/id="entry-error-(?:details|text)"/);
 assert.match(entry,/console\.warn\("Growhaven entry:",raw\)/);
});

test("Farm toolbar uses text-only Wallet and Graphics triggers and reduced height",()=>{
 assert.match(farmDockCSS,/#farm-top-navigation>#chain-world-panel>summary::after[^}]*content:none!important/);
 assert.match(farmDockCSS,/#farm-top-navigation>#graphics-menu>summary>span\[aria-hidden="true"\]\{display:none!important\}/);
 assert.match(farmDockCSS,/#farm-top-navigation>\.mode>button:not\(\[hidden\]\)\{[^}]*min-height:32px!important/);
});

test("Camera disclosure keeps original rotate and zoom controls and opens only on demand",()=>{
 const node=()=>({children:[],attrs:{},hidden:false,append(...x){this.children.push(...x)},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){this[k]=fn}});
 const camera=node(),turn={id:"turn"},zoom={id:"zoom"};camera.children=[turn,zoom];const created=[];
 const api=installCameraDisclosure({createElement:()=>{const n=node();created.push(n);return n;}},camera);
 const [actions,button]=created;assert.deepEqual(actions.children,[turn,zoom]);assert.equal(actions.hidden,true);assert.equal(button.attrs["aria-expanded"],"false");button.click();assert.equal(actions.hidden,false);assert.equal(button.attrs["aria-expanded"],"true");button.click();assert.equal(actions.hidden,true);api.setOpen(true);assert.equal(actions.hidden,false);
});

test("Auto-sign icon reuses the wallet trigger in the independent camera dock",()=>{
 assert.match(farmDockCSS,/#farm-camera-dock>#gameplay-session-open\[hidden\]/);
 assert.match(farmDockCSS,/#farm-camera-dock>#gameplay-session-open\[data-session-state="active"\]/);
 const hud=readFileSync(new URL("../../../app/ui/world-hud.mjs",import.meta.url),"utf8");
 assert.match(hud,/if\(session\)\{camera.append\(session\);if\(reason\)camera.append\(reason\);\}/);
 const farm=readFileSync(new URL("../../../app/chain/world-farm.mjs",import.meta.url),"utf8");
 assert.match(farm,/sessionButton\.dataset\.sessionState=/);
});

test("Full farm graphics page uses the adventure dialog and keeps diagnostics collapsed",()=>{
 assert.match(farmDockCSS,/#farm-adventure-menu \.graphics-content\{[^}]*position:static[^}]*width:100%/);
 assert.match(farmDockCSS,/#farm-adventure-menu #graphics-quality button\{[^}]*min-height:32px!important/);
 assert.match(farmDockCSS,/#farm-adventure-menu \.graphics-diagnostics:not\(\[open\]\)>small\{display:none!important\}/);
});

test("Field HUD reduces seed and status controls while preserving primary action",()=>{
 const player=readFileSync(new URL("../../../app/styles/player-ui.css",import.meta.url),"utf8");
 assert.match(player,/#actions:has\(#field-seed-trigger:not\(\[hidden\]\)\)>#target\{[^}]*padding:4px 7px/);
 assert.match(player,/#field-seed-trigger:not\(\[hidden\]\)\{[^}]*min-height:32px/);
});

test("Full farm resource icons reuse original item artwork without replacing resource counts",()=>{
 const hud=readFileSync(new URL("../../../app/ui/world-hud.mjs",import.meta.url),"utf8");
 assert.match(hud,/\[\["gold","coins"\],\["seed","seed"\],\["crop","wheat"\]\]/);
 assert.match(hud,/image.src=marketArt\(item\);previous.replaceWith\(image\)/);
 assert.match(hud,/installFarmResourceArt\(doc,bag\)/);
 for(const id of ["coins","seeds","harvest"])assert.ok(html.includes('<b id="'+id+'">—</b>'));
});

test("Farm and village have unique static IDs and stylesheet imports",()=>{
 for(const path of ["play.html","village.html"]){const source=readFileSync(new URL("../../../app/"+path,import.meta.url),"utf8");const ids=[...source.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);const links=[...source.matchAll(/<link[^>]*href="([^"]+\.css(?:\?[^"]*)?)"/g)].map(m=>m[1].split("?")[0]);assert.equal(new Set(ids).size,ids.length,path+" IDs");assert.equal(new Set(links).size,links.length,path+" stylesheets");}
 assert.equal([...html.matchAll(/\bid="notice"/g)].length,1);
});

test("Resource disclosure preserves the original readout and remembers visibility",()=>{
 const hud=readFileSync(new URL("../../../app/ui/world-hud.mjs",import.meta.url),"utf8");
 assert.match(hud,/group\.append\(bag,toggle\)/);const visibility=readFileSync(new URL("../../../app/ui/hud-visibility.mjs",import.meta.url),"utf8");assert.match(visibility,/target\.hidden=!value/);assert.match(hud,/growhaven-farm-resources-v1/);assert.match(hud,/installResourceDisclosure\(doc,bag\)/);assert.match(farmDockCSS,/#farm-resource-readout\[hidden\]\{display:none!important\}/);
});

test("The resource toggle also hides the existing map, camera and Auto-sign dock",()=>{
 const hud=readFileSync(new URL("../../../app/ui/world-hud.mjs",import.meta.url),"utf8");
 assert.match(hud,/targets:camera\?\[bag,camera\]:\[bag\]/);
 assert.match(farmDockCSS,/#farm-hud-dock #farm-camera-dock\[hidden\]\{display:none!important\}/);
});

import {installHudVisibility} from "../../../app/ui/world-hud.mjs";
test("Both HUD disclosures have independent persistent preferences and recovery cannot open them",()=>{
 const values=new Map(),doc={defaultView:{localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}}};
 const node=id=>({id,hidden:false,attrs:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,fn){this[k]=fn;}});
 const left=node("left"),right=node("right"),brand=node("brand"),menu=node("menu"),camera=node("camera");
 const recovery=installHudVisibility(doc,left,{key:"left",targets:[brand,menu],label:"location"});
 installHudVisibility(doc,right,{key:"right",targets:[camera],label:"tools"});
 assert.ok(brand.hidden&&menu.hidden&&camera.hidden);left.click();assert.ok(!brand.hidden&&!menu.hidden&&camera.hidden);assert.equal(values.get("left"),"open");assert.equal(values.get("right"),undefined);
 left.click();recovery.setAttention(true);assert.ok(brand.hidden&&menu.hidden&&camera.hidden);assert.equal(values.get("left"),"closed");assert.equal(left.attrs["data-attention"],"true");
 right.click();assert.equal(values.get("right"),"open");assert.equal(left.attrs["aria-expanded"],"false");
});

test("Farm and Village use the same independent HUD layout and preferences",()=>{
 const shared=readFileSync(new URL("../../../app/styles/hud-disclosure.css",import.meta.url),"utf8");
 const village=readFileSync(new URL("../../../app/village/village-hud.mjs",import.meta.url),"utf8");
 assert.match(shared,/\.game-hud-row\{display:grid/);assert.match(shared,/\.hud-side-left\{grid-template-columns:/);assert.match(shared,/\.hud-side-right\{grid-template-columns:/);assert.doesNotMatch(css,/\.full-world \.camera-tools\{/);
 assert.match(village,/from "\.\.\/ui\/hud-visibility\.mjs"/);assert.match(village,/estate\?\[resources,toolbar\]:\[toolbar\]/);assert.match(farmDockCSS,/\.brand \.mark\{display:none!important\}/);
});
