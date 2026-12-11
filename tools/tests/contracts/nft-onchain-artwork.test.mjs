import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../../../contracts/gno/world/productive-nft.gno",import.meta.url),"utf8");
test("canonical NFT contract embeds the exact class artwork bytes",()=>{
 for(const kind of ["hen","cow"]){
  const match=new RegExp('const '+kind+'ImageBase64="([A-Za-z0-9+/=]+)"').exec(source);
  assert.ok(match,kind);
  const svg=readFileSync(new URL("../../../app/assets/nft/"+kind+".svg",import.meta.url));
  assert.deepEqual(Buffer.from(match[1],"base64"),svg);
 }
 assert.match(source,/func TokenURI\(tid string\)string/);
 assert.doesNotMatch(source,/func SetTokenURI\(/);
});
