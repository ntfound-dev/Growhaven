import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {isFrontendFile} from "../../script/frontend/frontend-files.mjs";

test("published paths cover the game and omit development files", () => {
 for (const path of ["app/index.html", "app/play.html", "app/village.html",
  "app/assets/gameplay-sdk.mjs", "app/assets/nft/catalog.json", "app/chain/world-wallet.mjs"]) {
  assert.equal(isFrontendFile(path), true, path);
 }
 for (const path of ["index.html", "package.json", ".git/config", "docs/current-status.md", "tools/tests/foo.mjs",
  "api/village-presence.mjs", "contracts/gno/world/world.gno", "contracts/gno/legacy/realm-v3/world.gno",
  "app/assets/../../script/frontend/serve.mjs", "app/assets/notes.md"]) {
  assert.equal(isFrontendFile(path), false, path);
 }
});

test("old public links redirect to the app directory", () => {
 const {redirects} = JSON.parse(readFileSync(new URL("../../../vercel.json",import.meta.url),"utf8"));
 assert.equal(redirects.find(r=>r.source==="/").destination,"/app/");
 assert.equal(redirects.find(r=>r.source==="/gno3d").destination,"/app/");
 assert.equal(redirects.find(r=>r.source==="/gno3d/:path*").destination,"/app/:path*");
 assert.equal(isFrontendFile("gno3d/play.html"),false);
});

 test("organized frontend publishes only intended module and style directories", () => {
  for (const path of ["app/pages/game.mjs", "app/professions/rancher/ranch-scene.mjs", "app/professions/farmer/farm.mjs", "app/professions/chef/cafe-scene.mjs", "app/professions/craftsman/workshop-scene.mjs", "app/styles/entry-ui.css"]) assert.equal(isFrontendFile(path),true,path);
  for (const path of ["app/game.mjs", "app/assets/entry-ui.css", "app/professions/farmer/private.json", "app/styles/notes.md", "app/unknown/file.mjs"]) assert.equal(isFrontendFile(path),false,path);
});

test("3D entry pages resolve Three.js from the same origin and village startup has recovery",()=>{
 for(const name of ["play","village"]){
  const html=readFileSync(new URL("../../../app/"+name+".html",import.meta.url),"utf8");
  assert.match(html,/"three":"\.\/assets\/three\.mjs"/);
  assert.doesNotMatch(html,/cdn\.jsdelivr\.net\/npm\/three/);
 }
 const village=readFileSync(new URL("../../../app/village.html",import.meta.url),"utf8");
 assert.match(village,/id="village-loading"/);assert.match(village,/src="\.\/pages\/village-entry\.mjs\?rev=craftsman-workflow-1"/);
 const entry=readFileSync(new URL("../../../app/pages/village-entry.mjs",import.meta.url),"utf8");assert.match(entry,/import\("\.\/village\.mjs\?rev=craftsman-workflow-1"\)/);
 assert.equal(isFrontendFile("app/assets/three.mjs"),true);
 assert.equal(isFrontendFile("app/assets/three-license.txt"),true);
});
