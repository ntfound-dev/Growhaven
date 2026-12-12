import {cp, mkdir, readdir, rm, readFile, writeFile} from "node:fs/promises";
import {publicReleaseHtml,retiredFrontendPages,retiredFrontendHtml} from "./public-release.mjs";
const legacyRegression=process.argv.includes("--legacy-regression");
const v012Regression=process.argv.includes("--v012-regression");
if((legacyRegression||v012Regression)&&process.env.VERCEL)throw Error("Legacy regression build cannot be deployed on Vercel");
import {resolve, dirname} from "node:path";
import {build} from "esbuild";
import {isFrontendFile} from "./frontend-files.mjs";

const root = resolve(import.meta.dirname, "../../..");
const output = resolve(root, "dist");
await rm(output, {recursive:true, force:true});
const files = [];
async function collectFrontend(dir) {
 for (const entry of await readdir(resolve(root, dir), {withFileTypes:true})) {
  const path = dir + "/" + entry.name;
  if (entry.isDirectory()) await collectFrontend(path);
  else if (entry.isFile() && isFrontendFile(path)) files.push(path);
 }
}
await collectFrontend("app");
// Serve the pinned Three.js dependency from the same deployment, not a CDN.
const threeSource=new URL(import.meta.resolve("three"));
await mkdir(resolve(output,"app/assets"),{recursive:true});
await cp(threeSource,resolve(output,"app/assets/three.mjs"));
await cp(new URL("../LICENSE",threeSource),resolve(output,"app/assets/three-license.txt"));
for (const path of files) {
 const target = resolve(output, path);
 await mkdir(dirname(target), {recursive:true});
 if(!legacyRegression&&path.endsWith(".html"))await writeFile(target,publicReleaseHtml(path,await readFile(resolve(root,path),"utf8"),{version:v012Regression?"v012":"v013"}));
 else await cp(resolve(root, path), target);
}
if(legacyRegression){
 const fixture=resolve(root,"tools/tests/fixtures/retired-frontend");
 for(const path of ["world-play.html","world.html","network.html","asset-catalog.html","pages/launcher.mjs","pages/world-play.mjs","pages/network.mjs","ui/world-ui.mjs","professions/farmer/chain-farm.mjs"]){
  const target=resolve(output,"app",path);await mkdir(dirname(target),{recursive:true});await cp(resolve(fixture,path),target);
 }
 // Old trade UI is restored only for the explicitly isolated regression build.
 const tradePanel=await readFile(resolve(fixture,"market/legacy-trade-panel.mjs"),"utf8");
 await writeFile(resolve(output,"app/market/legacy-trade-panel.mjs"),tradePanel.replaceAll("../../../../../app/chain/","../chain/").replaceAll("../../../../../app/market/","./"));
 const tradePath=resolve(output,"app/village/village-trade.mjs"),trade=await readFile(tradePath,"utf8"),helpers=await readFile(resolve(fixture,"trade-form-fragment.txt"),"utf8");
 const oldRoute='if(["market","quests"].includes(selected.id)){line(body,"Open the current Growhaven world to trade.");return;}';
 if(!trade.includes(oldRoute)||!trade.includes(" async function task("))throw Error("Historical trade fixture no longer matches its integration point");
 await writeFile(tradePath,'import {fullGoods,fullSupplies} from "../chain/economy-contract.mjs";\nimport {renderLegacyTradePanel} from "../market/legacy-trade-panel.mjs";\n'+trade.replace(" async function task(",helpers+" async function task(").replace(oldRoute,'if(["market","quests"].includes(selected.id))renderLegacyTradePanel({doc,selected,full,section,form,line,button,d,inv,s,submit,locked,task,session});'));
 const index=resolve(output,"app/index.html"),html=await readFile(index,"utf8"),fragment=await readFile(resolve(fixture,"launcher-fragment.html"),"utf8");
 if(!html.includes("\n </div></section></main>"))throw Error("Historical launcher fixture container missing");
 await writeFile(index,html.replace("\n </div></section></main>",fragment+"\n </div></section></main>").replace('<body class="menu-active">','<body class="menu-active" data-entry-view="account">').replace('<script type="module" src="./pages/main-menu.mjs">','<script type="module" src="./pages/launcher.mjs"></script><script type="module" src="./pages/main-menu.mjs">'));
}else{
 for(const path of retiredFrontendPages)await writeFile(resolve(output,path),retiredFrontendHtml(path,v012Regression?"v012":"v013"));
}
await build({
 absWorkingDir:root, entryPoints:["app/chain/gameplay-sdk-entry.mjs"],
 bundle:true, format:"esm", platform:"browser", target:"es2022",
 inject:["app/chain/gameplay-buffer-shim.mjs"],
 alias:{crypto:"./app/chain/gameplay-crypto-shim.mjs"},
 outfile:resolve(output, "app/assets/gameplay-sdk.mjs")
});
