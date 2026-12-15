import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {professionTutorial,renderProfessionTutorial} from "../../../app/ui/profession-tutorial.mjs";

test("each profession has its own practical tutorial",()=>{
 const roles=["Farmer","Rancher","Chef","Craftsman"];
 const guides=roles.map(professionTutorial);
 assert.ok(guides.every(Boolean));
 assert.equal(new Set(guides.map(x=>x.title)).size,4);
 for(const guide of guides){
  assert.equal(guide.steps.length,4);
  assert.ok(guide.intro.length>20);
 }
 assert.match(professionTutorial("Starter").intro,/unlock/);
 assert.match(professionTutorial("Farmer").steps.join(" "),/harvest.*sell/i);
 assert.match(professionTutorial("Rancher").steps.join(" "),/apiary/i);
 assert.match(professionTutorial("Chef").steps.join(" "),/recipe.*café/i);
 assert.match(professionTutorial("Craftsman").steps.join(" "),/iron ingots/i);
 assert.equal(professionTutorial("Unknown"),null);
});

test("tutorial renderer shows only the selected role and does not create game actions",()=>{
 const node=tag=>({tag,textContent:"",className:"",children:[],append(...items){this.children.push(...items);},replaceChildren(){this.children=[];}});
 const doc={createElement:tag=>node(tag)};
 const root=node("root");
 assert.equal(renderProfessionTutorial(root,"Chef",doc),true);
 assert.equal(root.className,"profession-tutorial");
 assert.equal(root.children[0].textContent,"Chef tutorial");
 assert.equal(root.children[2].tag,"ol");
 assert.equal(root.children[2].children.length,4);
 assert.match(root.children[2].children[0].textContent,/pantry/i);
 assert.equal(renderProfessionTutorial(root,"Rancher",doc),true);
 assert.equal(root.children[0].textContent,"Rancher tutorial");
 assert.match(root.children[2].children[0].textContent,/Ranch Gate/i);
 assert.equal(renderProfessionTutorial(root,"Unknown",doc),false);
 assert.match(root.children[0].textContent,/Connect and sync/);
});

test("profession tutorials are available in farm and profession-estate menus",()=>{
 const farm=readFileSync(new URL("../../../app/ui/farm-handbook.mjs",import.meta.url),"utf8");
 const village=readFileSync(new URL("../../../app/village/village-hud.mjs",import.meta.url),"utf8");
 const html=readFileSync(new URL("../../../app/village.html",import.meta.url),"utf8");
 const css=readFileSync(new URL("../../../app/styles/village-menu-ui.css",import.meta.url),"utf8");
 const farmCss=readFileSync(new URL("../../../app/styles/farm-dock-ui.css",import.meta.url),"utf8");
 assert.match(farm,/renderProfessionTutorial\(guideRoot,adventureReferenceRole/);assert.match(farm,/if\(!openTutorial\(\)\)openPage\("guide"\)/);assert.match(village,/page==="guide"&&openTutorial\(\)/);
 assert.match(village,/renderProfessionTutorial\(guideRoot,guideRole\(\),doc\)/);
 assert.match(html,/id="village-menu-guide-open"[^>]*data-menu-open="guide"/);
 assert.match(html,/data-menu-page="guide"/);
 assert.match(css,/\.profession-tutorial ol/);
 assert.match(farmCss,/\.farm-handbook #farm-handbook-guide\{--handbook-icon:/);
});
