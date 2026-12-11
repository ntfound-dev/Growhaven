import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const file=p=>new URL("../"+p,import.meta.url);
test("production root opens the launcher and preserves the existing 3D game",()=>{
 const config=JSON.parse(readFileSync(file("vercel.json"),"utf8"));
 assert.deepEqual(config.redirects.find(r=>r.source==="/"),{source:"/",destination:"/gno3d/",permanent:false});
 assert.match(readFileSync(file("index.html"),"utf8"),/url=\/gno3d\//);
 assert.match(readFileSync(file("gno3d/index.html"),"utf8"),/id="world-full-start" type="button">Play Growhaven/);
 assert.match(readFileSync(file("gno3d/play.html"),"utf8"),/id="world"/);
 assert.doesNotMatch(readFileSync(file("gno3d/play.html"),"utf8"),/id="chain-connect"/);
 assert.match(readFileSync(file("script/serve.mjs"),"utf8"),/location:'\/gno3d\/'/);
});
test("retired 2D edition is not shipped",()=>{
 for(const path of ["src/app.js","src/engine.js","manifest.webmanifest","contracts/GrowhavenGame.sol","foundry.toml"])assert.equal(existsSync(file(path)),false,path);
 assert.match(readFileSync(file("gno3d/farm.mjs"),"utf8"),/growhaven-3d-v1/);
});

test("entry splash uses real 3D backdrop and preserves recovery actions",()=>{
 const html=readFileSync(file("gno3d/play.html"),"utf8");
 const css=readFileSync(file("gno3d/assets/entry-ui.css"),"utf8");
 assert.match(html,/class="entry-masthead"/);assert.match(html,/src="\.\/assets\/growhaven-logo\.webp"/);assert.match(html,/href="\.\/assets\/entry-ui\.css"/);
 assert.match(html,/class="entry-content"/);
 for(const id of ["entry-screen","entry-title","entry-message","entry-recovery","entry-connect","entry-error-details","entry-error-text","entry-reload"])assert.equal(html.split('id="'+id+'"').length,2,id);
 assert.match(html,/role="progressbar" aria-label="Loading farm"/);
 assert.doesNotMatch(html,/class="entry-landscape"|id="entry-land-clip"/);
 assert.match(css,/url\("\.\/valley\.webp"\)/);
 assert.match(css,/#entry-screen \.entry-shell\{[^}]*420px/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/#entry-screen \[hidden\]\{display:none!important\}/);
});

test("V012 character creation and starter recovery live on the home screen",()=>{const h=readFileSync(file("gno3d/index.html"),"utf8"),entry=readFileSync(file("gno3d/play-entry.mjs"),"utf8");for(const id of ["account-setup","create","username","claim","pack","starter-progress","enter-link","receipt","recover"])assert.equal(h.split('id="'+id+'"').length,2,id);assert.ok(h.indexOf('id="create"')<h.indexOf('id="enter-link"'));assert.match(h,/href="\.\/play\.html\?mode=world-v012"/);assert.match(entry,/location\.replace\("\.\/#account-setup"\)/);});

test("retired standalone onboarding and market code is removed; bookmarks route only to beta",()=>{for(const path of ["gno3d/onboarding-v012.html","gno3d/onboarding-v012.css","gno3d/market-v012.html","gno3d/assets/grow-exchange-redirect.mjs"])assert.equal(existsSync(file(path)),false,path);const config=JSON.parse(readFileSync(file("vercel.json"),"utf8"));for(const path of ["onboarding-v012.html","market-v012.html"]){const routes=config.redirects.filter(r=>r.source==="/gno3d/"+path);assert.ok(routes.length);assert.ok(routes.every(r=>/v013/.test(r.destination)));}const hud=readFileSync(file("gno3d/assets/village-hud.mjs"),"utf8");assert.match(hud,/releaseHome\(release\)/);assert.match(hud,/growhaven:quest-board-visited:/);});

test("onboarding sheet requires a player confirmation and retains transaction recovery",()=>{const h=readFileSync(file("gno3d/index.html"),"utf8"),m=readFileSync(file("gno3d/onboarding-v012.mjs"),"utf8");assert.match(h,/id="confirmation-sheet"/);assert.match(h,/value="cancel"/);assert.match(m,/if\(!await confirmSheet/);assert.match(m,/api\.submit\(scope,\{action,args\},true\)/);assert.match(m,/api\.pending\(scope\)/);assert.match(m,/await checkPending\(\)/);assert.doesNotMatch(m,/\bconfirm\(/);assert.match(h,/farmer-female\.webp/);assert.match(h,/id="social-sheet"/);assert.equal((h.match(/<button disabled>Link<\/button>/g)||[]).length,3);});

// Restore the inner-content transparency requirement removed in b1e5534: one loading board, no nested fill.
test("loading content stays transparent inside the single timber board",()=>{const css=readFileSync(file("gno3d/assets/entry-ui.css"),"utf8");assert.match(css,/#entry-screen \.entry-content\{[^}]*background:none/);});
test("free claim display matches contract grant; paid preview cannot initiate a purchase",async()=>{const {freeStartPack}=await import("../gno3d/assets/onboarding-packs.mjs");const contract=readFileSync(file("contracts/gno/world/farm.gno"),"utf8");const claim=contract.match(/func claimFarm\(owner address\)\s*\{[\s\S]*?\n\}/)[0];const expected=[["Coin","coins"],["wheat seeds","seeds"],["corn seeds","cornSeeds"]].map(([name,key])=>({name,quantity:Number(claim.match(new RegExp("\\b"+key+":(\\d+)"))[1])}));assert.deepEqual(freeStartPack.items,expected);assert.equal(freeStartPack.priceGrow,0);const h=readFileSync(file("gno3d/index.html"),"utf8");assert.match(h,/id="start-free"[^>]*checked/);assert.match(h,/id="start-grow"[^>]*disabled/);assert.match(h,/Segera hadir/);const c=readFileSync(file("gno3d/onboarding-v012.mjs"),"utf8");assert.match(c,/el\("claim"\)\.onclick=\(\)=>submit\("Claim"\)/);assert.doesNotMatch(c,/\b(?:BuyPremium|BuyPack|BuyWelcomePack|BuyProfessionPack)\b/);});
test("onboarding portraits are real distinct files referenced within the creation form",()=>{const h=readFileSync(file("gno3d/index.html"),"utf8"),form=h.match(/<form id="create">[\s\S]*?<\/form>/)[0];assert.match(form,/farmer-male\.webp/);assert.match(form,/farmer-female\.webp/);const male=readFileSync(file("gno3d/assets/farmer-male.webp")),female=readFileSync(file("gno3d/assets/farmer-female.webp"));assert.ok(male.length>0&&female.length>0);assert.notDeepEqual(male,female);});
