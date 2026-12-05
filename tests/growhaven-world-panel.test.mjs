import test from "node:test";import assert from "node:assert/strict";import {productionActions} from "../gno3d/world-profile-panel.mjs";import {readFileSync} from "node:fs";
test("World 3D production uses real inventory and commercial slot rules",()=>{
 const p={inventory:{claimed:true,role:"Farmer",cornSeeds:2,corn:1,fertilizer:1},production:[{ready:0,animalReady:0},{ready:50,fertilized:false,animalReady:0},{ready:100,animalReady:0}]};
 assert.deepEqual(productionActions(p,0,25),["PlantCorn","Feed"]);assert.deepEqual(productionActions(p,1,25),["FertilizeCorn"]);assert.deepEqual(productionActions(p,2,100),["HarvestCorn"]);assert.deepEqual(productionActions({...p,inventory:{...p.inventory,role:"Rancher"}},2,100),["Feed"]);assert.deepEqual(productionActions(null,0,0),[]);
});
test("launcher makes World Full primary while preserving legacy worlds",()=>{
 const s=readFileSync(new URL("../gno3d/launcher.mjs",import.meta.url),"utf8");assert.match(s,/world-full-start"\)\.onclick=\(\)=>enter\("world-full"\)/);assert.match(s,/wallet-start"\)\.onclick=\(\)=>enter\("world"\)/);assert.match(s,/valley-start"\)\.onclick=\(\)=>enter\("gno"\)/);
});

test("World Full main CTA precedes offline play and legacy routes stay in advanced menu",()=>{const html=readFileSync(new URL("../gno3d/index.html",import.meta.url),"utf8");assert.ok(html.indexOf('id="world-full-start"')<html.indexOf('id="local-start"'));const advanced=html.slice(html.indexOf('<details class="advanced"'));assert.match(advanced,/id="wallet-start"/);assert.match(advanced,/id="valley-start"/);assert.match(advanced,/href="\.\/world-play\.html\?realm=full"/);});
