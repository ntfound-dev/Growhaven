import {cp, mkdir, readdir, rm, readFile, writeFile} from "node:fs/promises";
import {publicReleaseHtml,retiredFrontendPages,retiredFrontendHtml} from "./public-release.mjs";
const legacyRegression=process.argv.includes("--legacy-regression");
const v012Regression=process.argv.includes("--v012-regression");
if((legacyRegression||v012Regression)&&process.env.VERCEL)throw Error("Legacy regression build cannot be deployed on Vercel");
import {resolve, dirname} from "node:path";
import {build} from "esbuild";
import {spawnSync} from "node:child_process";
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

// Build the large wallet bundle only for the explicitly enabled release / acceptance run.
if(process.argv.includes("--wallet")){
 if(legacyRegression||v012Regression)throw Error("AppKit belongs to the current public release");
 const projectId=(process.env.REOWN_PROJECT_ID||"f9103f93d79b1a508603dd60308e1c6c").trim();
 if(!/^[a-fA-F0-9]{32}$/.test(projectId))throw Error("Invalid public Reown project ID");
 const result=spawnSync("npm",["run","build","--prefix","packages/wallet"],{cwd:root,stdio:"inherit"});
 if(result.error||result.status!==0)throw result.error??Error("Wallet bundle build failed");
 await cp(resolve(root,"packages/wallet/dist/appkit-wallet.mjs"),resolve(output,"app/assets/appkit-wallet.mjs"));
 const index=resolve(output,"app/index.html"),html=await readFile(index,"utf8");
 await writeFile(index,html.replace('<body class="menu-active">','<body class="menu-active" data-appkit-project="'+projectId+'">'));
}

// Stellar has its own pinned dependency tree and lazy bundle, never the Gno SDK.
if(process.argv.includes("--stellar")){
 if(legacyRegression||v012Regression)throw Error("Stellar belongs to the current public release");
 await buildStellar();
}
async function buildStellar(){
 const stellarRoot=resolve(root,"packages/wallet/stellar");
 // A reviewed lockfile is required; never resolve new dependencies during a production build.
 await readFile(resolve(stellarRoot,"package-lock.json"));
 await build({absWorkingDir:root,entryPoints:["packages/wallet/stellar/browser-entry.mjs"],bundle:true,format:"esm",platform:"browser",target:"es2022",outfile:resolve(output,"app/assets/stellar-wallet.mjs")});
 const index=resolve(output,"app/index.html"),html=await readFile(index,"utf8");
 const label='<span class="menu-network-label"><span class="menu-network-dot"></span>Onyx testnet</span>';
 if(!html.includes(label))throw Error("Network selector integration point missing");
 const selector='<button type="button" data-menu-dialog="menu-network" aria-label="Choose network" data-menu-aria="chooseNetwork"><span class="menu-network-dot" aria-hidden="true"></span><span data-network-label>Onyx Testnet</span><span aria-hidden="true">▾</span></button>';
 const dialog='<dialog id="menu-network" class="menu-dialog network-picker" aria-labelledby="menu-network-title"><header class="network-picker-heading"><h2 id="menu-network-title" data-menu-text="chooseNetwork">Choose network</h2><form method="dialog"><button type="submit" class="network-picker-close" aria-label="Close" data-menu-aria="closeNetwork">×</button></form></header><p data-menu-text="networkProgress">Your character and progress are separate on each network.</p><div class="network-picker-options"><a class="network-picker-option" href="./" data-network-choice="gno" data-current-network="true"><span class="network-picker-symbol" aria-hidden="true">G</span><span class="network-picker-copy"><strong>Gno.land</strong><small>Onyx Testnet</small></span><span class="network-picker-current" data-menu-text="currentNetwork">Current</span></a><a class="network-picker-option" href="./?network=stellar" data-network-choice="stellar"><span class="network-picker-symbol" aria-hidden="true">S</span><span class="network-picker-copy"><strong>Stellar</strong><small>Testnet</small></span><span class="network-picker-current" data-menu-text="currentNetwork" hidden>Current</span></a></div></dialog>';
 const page=resolve(output,"app/stellar.html"),stellar=await readFile(page,"utf8");
 // Keep the game-specific panels and confirmation dialog inert until the Stellar
 // adapter is selected. The landing, account and character markup come from index.html.
 const start=stellar.indexOf('<section class="stellar-paper"'),end=stellar.indexOf('\n<footer>',start);
 const confirm=stellar.match(/<dialog id="stellar-confirm"[\s\S]*?<\/dialog>/)?.[0];
 if(start<0||end<0||!confirm)throw Error("Stellar account integration points missing");
 // The canonical Gno play page owns the resource cells, location plaque and
 // analog markup. Stellar supplies only data and action handlers.
 const play=await readFile(resolve(root,"app/play.html"),"utf8");
 const brandStart=play.indexOf('<div class="brand">'),statsStart=play.indexOf('<div class="stats"',brandStart),headerEnd=play.indexOf('</header>',statsStart);
 const pad=play.match(/<div id="pad"[^>]*>[\s\S]*?<\/div>/)?.[0];
 if(brandStart<0||statsStart<0||headerEnd<0||!pad)throw Error("Shared gameplay HUD integration points missing");
 const brand=play.slice(brandStart,statsStart).replace('<div class="brand">','<div class="brand" id="stellar-location-readout">').replace('id="location"','id="stellar-location"');
 const stats=play.slice(statsStart,headerEnd).replace('<div class="stats"','<div class="stats" id="estate-resource-hud" data-estate-hud').replaceAll('id="coins"','data-resource="coin"').replaceAll('id="seeds"','data-resource="secondary"').replaceAll('id="harvest"','data-resource="tertiary"');
 const original=stellar.slice(start,end);
 const shared=original.replace('<div id="estate-resource-hud" class="estate-hud" data-estate-hud aria-label="Player resources"></div>',brand)
 .replace('<div id="stellar-hud-tools"',stats+'<div id="stellar-hud-tools"')
 .replace('<div data-stick class="estate-stick" role="group" aria-label="Analog movement"><span></span></div>',pad.replace('<div id="pad"','<div id="pad" data-stick'))
 .replace('<div class="game-hud-row stellar-game-hud">','<div class="game-hud-row stellar-game-hud shared-game-hud">');
 if(shared===original||!shared.includes('id="stellar-location-readout"')||!shared.includes('data-stick id=')&&!shared.includes('id="pad" data-stick'))throw Error("Shared world HUD mount missing");
 const extras='<template id="stellar-account-extras">'+shared+confirm+'</template>';
 await writeFile(index,html.replace(label,selector).replace('</body>',dialog+extras+'</body>').replace('<body class="menu-active"','<body data-stellar-enabled="true" class="menu-active"'));
 // Retain the public bookmark without retaining a second public account page.
 await writeFile(page,'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Growhaven</title><meta http-equiv="refresh" content="0;url=./?network=stellar#account-setup"></head><body><a href="./?network=stellar#account-setup">Open Growhaven</a></body></html>');

}
