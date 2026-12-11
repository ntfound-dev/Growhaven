import test from "node:test";import assert from "node:assert/strict";import {productionActions,journalFieldRows} from "../../../../app/player/world-profile-panel.mjs";import {readFileSync} from "node:fs";
test("World 3D production uses real inventory and commercial slot rules",()=>{
 const p={inventory:{claimed:true,role:"Farmer",cornSeeds:2,corn:1,fertilizer:1},production:[{ready:0,animalReady:0},{ready:50,fertilized:false,animalReady:0},{ready:100,animalReady:0}]};
 assert.deepEqual(productionActions(p,0,25),["PlantCorn","Feed"]);assert.deepEqual(productionActions(p,1,25),["FertilizeCorn"]);assert.deepEqual(productionActions(p,2,100),["HarvestCorn"]);assert.deepEqual(productionActions({...p,inventory:{...p.inventory,role:"Rancher"}},2,100),["Feed"]);assert.deepEqual(productionActions(null,0,0),[]);
});
test("launcher makes World Full primary while preserving legacy worlds",()=>{
 const s=readFileSync(new URL("../../fixtures/retired-frontend/pages/launcher.mjs",import.meta.url),"utf8");assert.match(s,/world-full-start"\)\.onclick=\(\)=>enter\("world-full"\)/);assert.match(s,/wallet-start"\)\.onclick=\(\)=>enter\("world"\)/);assert.match(s,/valley-start"\)\.onclick=\(\)=>enter\("gno"\)/);
});

test("V012 Play is primary and all previous worlds stay in advanced menu",()=>{const html=readFileSync(new URL("../../../../app/index.html",import.meta.url),"utf8")+readFileSync(new URL("../../fixtures/retired-frontend/launcher-fragment.html",import.meta.url),"utf8");assert.ok(html.indexOf('id="enter-link"')<html.indexOf('id="local-start"'));const advanced=html.slice(html.indexOf('<details class="advanced"'));assert.match(advanced,/id="world-full-start"/);assert.match(advanced,/id="wallet-start"/);assert.match(advanced,/id="valley-start"/);assert.match(advanced,/href="\.\/world-play\.html\?realm=full"/);});

test("Field journal uses actual physical placement and retains unplaced crops without double counting",()=>{
 const wheat={ready:120,watered:true},tomato={item:"tomato",ready:130,watered:false,fertilized:true},corn={item:"corn",ready:150,watered:false,fertilized:false};
 const result=journalFieldRows({beds:[{kind:"commercial",job:tomato},{kind:"wheat",job:wheat},{kind:"empty",job:{ready:0}}],overflow:[1]},{cropJobs:[tomato,corn]});
 assert.deepEqual(result.beds.map(b=>[b.label,b.crop]),[["Plot 1","tomato"],["Plot 2","wheat"],["Plot 3",null]]);
 assert.equal(result.overflow.length,1);assert.equal(result.overflow[0].crop,"corn");
});
