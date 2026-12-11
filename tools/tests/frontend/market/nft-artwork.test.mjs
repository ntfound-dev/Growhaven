import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ASSET_CATALOG,assetArtwork} from "../../../../app/market/asset-catalog.mjs";
test("all seven GDD class illustrations exist and are classified",()=>{
 const manifest=JSON.parse(readFileSync(new URL("../../../../app/assets/nft/catalog.json",import.meta.url),"utf8"));
 assert.deepEqual(manifest.assets,ASSET_CATALOG);
 assert.equal(ASSET_CATALOG.length,7);
 assert.deepEqual(ASSET_CATALOG.filter(a=>a.status==="grc721-candidate").map(a=>a.kind),["hen","cow","land","facility","tool","vehicle"]);
 for(const item of ASSET_CATALOG){const svg=readFileSync(new URL("../../../../app/"+item.image.slice(2),import.meta.url),"utf8");assert.match(svg,/<svg /);assert.match(svg,/<\/svg>/);assert.doesNotMatch(svg,/<script|onload=/i);}
 for(const kind of ["land","facility","tool","vehicle","cosmetic","unknown"])assert.throws(()=>assetArtwork(kind));
 assert.equal(assetArtwork("hen").image,"./assets/nft/hen.svg");
 assert.equal(assetArtwork("cow").image,"./assets/nft/cow.svg");
});
