import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
test("unique tools embed the exact original artwork",()=>{
 const source=readFileSync(new URL("../../../contracts/gno/world/productive-nft.gno",import.meta.url),"utf8");
 const m=/const toolImageBase64="([A-Za-z0-9+/=]+)"/.exec(source);assert.ok(m);
 assert.deepEqual(Buffer.from(m[1],"base64"),readFileSync(new URL("../../../app/assets/nft/tool.svg",import.meta.url)));
 assert.match(source,/func ToolTokenURI\(/);assert.match(source,/toolLedger\.Burn\(/);
});
