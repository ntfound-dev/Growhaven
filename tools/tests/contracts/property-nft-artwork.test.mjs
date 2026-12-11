import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
test("immutable expansion right artwork matches original SVG bytes",()=>{
 const source=readFileSync(new URL("../../../contracts/gno/world/productive-nft.gno",import.meta.url),"utf8");
 for(const kind of ["land","facility"]){const m=new RegExp('const '+kind+'ImageBase64="([A-Za-z0-9+/=]+)"').exec(source);assert.ok(m);assert.deepEqual(Buffer.from(m[1],"base64"),readFileSync(new URL("../../../app/assets/nft/"+kind+".svg",import.meta.url)));}
 assert.match(source,/func PropertyTokenURI\(/);
});
