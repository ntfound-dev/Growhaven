import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const file=p=>new URL("../"+p,import.meta.url);
test("production root opens the launcher and preserves the existing 3D game",()=>{
 const config=JSON.parse(readFileSync(file("vercel.json"),"utf8"));
 assert.deepEqual(config.redirects,[{source:"/",destination:"/gno3d/",permanent:false}]);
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
