import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const file=p=>new URL("../../../../"+p,import.meta.url);
test("production root opens the launcher and preserves the existing 3D game",()=>{
 const config=JSON.parse(readFileSync(file("vercel.json"),"utf8"));
 assert.deepEqual(config.redirects.find(r=>r.source==="/"),{source:"/",destination:"/app/",permanent:false});
 assert.equal(existsSync(file("index.html")),false,"Root uses the server redirect, not a duplicate HTML launcher");
 assert.ok(existsSync(file("app/index.html")));
 assert.match(readFileSync(file("tools/tests/fixtures/retired-frontend/launcher-fragment.html"),"utf8"),/id="world-full-start" type="button">Play Growhaven/);
 assert.doesNotMatch(readFileSync(file("app/index.html"),"utf8"),/world-full-start|local-start|legacy-appearance/);
 assert.match(readFileSync(file("app/play.html"),"utf8"),/id="world"/);
 assert.doesNotMatch(readFileSync(file("app/play.html"),"utf8"),/id="chain-connect"/);
 assert.match(readFileSync(file("tools/script/frontend/serve.mjs"),"utf8"),/location:'\/app\/'/);
});
test("retired 2D edition is not shipped",()=>{
 for(const path of ["src/app.js","src/engine.js","manifest.webmanifest","contracts/GrowhavenGame.sol","foundry.toml"])assert.equal(existsSync(file(path)),false,path);
 assert.doesNotMatch(readFileSync(file("app/pages/game.mjs"),"utf8"),/growhaven-3d-v1|load\(localStorage\)|\b(?:beginWork|advanceWork|poultryAction|natureAction|buyGear|withBasket)\(/);
});

test("entry splash uses real 3D backdrop and preserves recovery actions",()=>{
 const html=readFileSync(file("app/play.html"),"utf8");
 const css=readFileSync(file("app/styles/entry-ui.css"),"utf8");
 assert.match(html,/class="entry-masthead"/);assert.match(html,/src="\.\/assets\/growhaven-logo\.webp"/);assert.match(html,/href="\.\/styles\/entry-ui\.css"/);
 assert.match(html,/class="entry-content"/);
 for(const id of ["entry-screen","entry-title","entry-message","entry-recovery","entry-connect","entry-reload"])assert.equal(html.split('id="'+id+'"').length,2,id);
 assert.match(html,/role="progressbar" aria-label="Loading farm"/);
 const controller=readFileSync(file("app/pages/play-entry.mjs"),"utf8");
 assert.doesNotMatch(html,/entry-error-details|entry-error-text|Technical details|Wallet help/);
 assert.match(html,/class="entry-back" href="\.\/">Back to main menu/);
 assert.doesNotMatch(controller,/el\("entry-recovery"\)\.querySelector\("a"\)/);
 assert.doesNotMatch(controller,/entry-error-details|entry-error-text/);
 assert.match(controller,/console\.warn\("Growhaven entry:",raw\)/);
 assert.doesNotMatch(css,/#entry-screen[^\n]*\.entry-shell/,"Recovery must not introduce a separate board design");
 const home=readFileSync(file("app/index.html"),"utf8"),onboarding=readFileSync(file("app/pages/onboarding-v012.mjs"),"utf8");
 assert.doesNotMatch(home,/onboarding-error|Technical details/);assert.doesNotMatch(onboarding,/onboarding-error/);assert.match(onboarding,/console\.warn\("Onboarding",raw\)/);
 assert.doesNotMatch(html,/class="entry-landscape"|id="entry-land-clip"/);
 assert.match(css,/url\("\.\.\/assets\/valley\.webp"\)/);
 assert.match(css,/\.entry-screen \.entry-shell\{[^}]*420px/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/\.entry-screen \[hidden\]\{display:none!important\}/);
});

test("V012 character creation and starter recovery live on the home screen",()=>{const h=readFileSync(file("app/index.html"),"utf8"),entry=readFileSync(file("app/pages/play-entry.mjs"),"utf8");for(const id of ["account-setup","create","username","claim","pack","starter-progress","enter-link","receipt","recover"])assert.equal(h.split('id="'+id+'"').length,2,id);assert.ok(h.indexOf('id="create"')<h.indexOf('id="enter-link"'));assert.match(h,/href="\.\/play\.html\?mode=world-v012"/);assert.match(entry,/location\.replace\("\.\/#account-setup"\)/);});

test("retired standalone onboarding and market code is removed; bookmarks route only to beta",()=>{for(const path of ["app/onboarding-v012.html","app/onboarding-v012.css","app/market-v012.html","app/assets/grow-exchange-redirect.mjs"])assert.equal(existsSync(file(path)),false,path);const config=JSON.parse(readFileSync(file("vercel.json"),"utf8"));for(const path of ["onboarding-v012.html","market-v012.html"]){const routes=config.redirects.filter(r=>r.source==="/app/"+path);assert.ok(routes.length);assert.ok(routes.every(r=>/v013/.test(r.destination)));}const hud=readFileSync(file("app/village/village-hud.mjs"),"utf8");assert.match(hud,/releaseHome\(release\)/);assert.match(hud,/growhaven:quest-board-visited:/);});

test("onboarding sheet requires a player confirmation and retains transaction recovery",()=>{const h=readFileSync(file("app/index.html"),"utf8"),m=readFileSync(file("app/pages/onboarding-v012.mjs"),"utf8");assert.match(h,/id="confirmation-sheet"/);assert.match(h,/value="cancel"/);assert.match(m,/if\(!await confirmSheet/);assert.match(m,/api\.submit\(scope,\{action,args\},true\)/);assert.match(m,/api\.pending\(scope\)/);assert.match(m,/await checkPending\(\)/);assert.doesNotMatch(m,/\bconfirm\(/);assert.match(h,/farmer-female\.webp/);assert.match(h,/id="social-sheet"/);const sheet=h.match(/<dialog id="social-sheet"[\s\S]*?<\/dialog>/)[0];const providers=[...sheet.matchAll(/<div data-social-provider="([^"]+)">([\s\S]*?)<\/div>/g)];assert.deepEqual(providers.map(row=>row[1]),["google","telegram","discord","x"]);for(const [,name,markup] of providers){assert.match(markup,/<button type="button" hidden disabled>Connect<\/button>/,name);assert.match(markup,/<small hidden><\/small>/,name);}assert.doesNotMatch(sheet,/Verify wallet first|Not available/);});

// Restore the inner-content transparency requirement removed in b1e5534: one loading board, no nested fill.
test("loading content stays transparent inside the single timber board",()=>{const css=readFileSync(file("app/styles/entry-ui.css"),"utf8");assert.match(css,/\.entry-screen \.entry-content\{[^}]*background:none/);});
test("free claim display matches contract grant; paid preview cannot initiate a purchase",async()=>{const {freeStartPack}=await import("../../../../app/player/onboarding-packs.mjs");const contract=readFileSync(file("contracts/gno/world/farm.gno"),"utf8");const claim=contract.match(/func claimFarm\(owner address\)\s*\{[\s\S]*?\n\}/)[0];const expected=[["Coin","coins"],["wheat seeds","seeds"],["corn seeds","cornSeeds"]].map(([name,key])=>({name,quantity:Number(claim.match(new RegExp("\\b"+key+":(\\d+)"))[1])}));assert.deepEqual(freeStartPack.items,expected);assert.equal(freeStartPack.priceGrow,0);const h=readFileSync(file("app/index.html"),"utf8");assert.match(h,/id="start-free"[^>]*checked/);assert.match(h,/id="start-grow"[^>]*disabled/);const paid=h.match(/<article class="start-pack-card" id="start-grow-card">[\s\S]*?<\/article>/)[0];assert.match(paid,/data-menu-text="copy6">Coming soon<\/p>/);const {menuStrings,menuLanguage}=await import("../../../../app/ui/menu-language.mjs");assert.equal(menuLanguage(undefined),"en");assert.deepEqual(menuStrings.copy6,["Coming soon","Segera hadir"]);assert.deepEqual(menuStrings.starterUnavailable,["Package details and price are not available yet.","Isi dan harga paket belum tersedia."]);assert.match(paid,/id="start-grow-status" data-menu-text="starterUnavailable"/);const c=readFileSync(file("app/pages/onboarding-v012.mjs"),"utf8");assert.match(c,/el\("claim"\)\.onclick=\(\)=>submit\("Claim"\)/);assert.doesNotMatch(c,/\b(?:BuyPremium|BuyPack|BuyWelcomePack|BuyProfessionPack)\b/);});
test("onboarding portraits are real distinct files referenced within the creation form",()=>{const h=readFileSync(file("app/index.html"),"utf8"),form=h.match(/<form id="create">[\s\S]*?<\/form>/)[0];assert.match(form,/farmer-male\.webp/);assert.match(form,/farmer-female\.webp/);const male=readFileSync(file("app/assets/farmer-male.webp")),female=readFileSync(file("app/assets/farmer-female.webp"));assert.ok(male.length>0&&female.length>0);assert.notDeepEqual(male,female);});

import {sceneEntryReady} from "../../../../app/ui/scene-reveal.mjs";
test("entry waits for the registered avatar, not unrelated market reads",()=>{
 const base={requiresCharacter:true,characterReady:false,identitySettled:false,hasAccount:true,allowGuest:true};
 assert.equal(sceneEntryReady(base),false);
 assert.equal(sceneEntryReady({...base,characterReady:true}),true);
 assert.equal(sceneEntryReady({...base,identitySettled:true}),false);
 assert.equal(sceneEntryReady({...base,identitySettled:true,pending:true}),true);
 assert.equal(sceneEntryReady({...base,identitySettled:true,hasAccount:false}),true);
 assert.equal(sceneEntryReady({...base,hasAccount:false}),false);
 assert.equal(sceneEntryReady({...base,requiresCharacter:false}),true);
});
