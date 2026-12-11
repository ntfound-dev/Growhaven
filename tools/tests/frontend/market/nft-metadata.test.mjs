import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {rawCid,rawCar,buildArtwork,buildToken} from "../../../script/assets/nft-ipfs.mjs";
import {tokenId,parseAssetMetadata,metadataForToken} from "../../../../app/market/nft-metadata.mjs";
const hen='("v1|hen|1|1 corn|60|2 eggs" string)',cow='("v1|cow|1|2 corn|120|2 milk,1 fertilizer" string)';
test("CIDv1 raw SHA-256 known vector and CAR payload",()=>{
 const bytes=Buffer.from("hello");
 assert.equal(rawCid(bytes).cid,"bafkreibm6jg3ux5qumhcn2b3flc3tyu6dmlb4xa7u5bf44yegnrjhc4yeq");
 const x=rawCar(bytes);assert.equal(x.cid,rawCid(bytes).cid);assert.deepEqual(x.car.subarray(-5),bytes);
 assert.ok(x.car.includes(rawCid(bytes).binary));
});
test("strict canonical metadata and token identity",()=>{
 assert.equal(parseAssetMetadata(hen).kind,"hen");assert.equal(parseAssetMetadata(cow).seconds,120);
 assert.equal(parseAssetMetadata('("missing" string)'),null);
 for(const x of ["0","01","-1","1000000001",1])assert.throws(()=>tokenId(x));
 assert.throws(()=>parseAssetMetadata('("v1|land|1|1 corn|60|2 eggs" string)'));
 assert.throws(()=>parseAssetMetadata('("v1|hen|1|1 corn|5|2 eggs" string)'));
 const cid=rawCid(Buffer.from("art")).cid,m=metadataForToken("7",cow,cid);
 assert.equal(m.name,"Growhaven Cow #7");assert.equal(m.image,"ipfs://"+cid);assert.equal(m.properties.token_id,"7");assert.equal(m.attributes[3].value,120);
 assert.equal(Object.hasOwn(m,"owner"),false);assert.throws(()=>metadataForToken("7",'("missing" string)',cid));
});
test("all seven class blocks and distinct token metadata are reproducible",()=>{
 const out=mkdtempSync(join(tmpdir(),"growhaven-nft-"));
 try{
  const a=buildArtwork(out);assert.equal(a.length,7);assert.equal(new Set(a.map(x=>x.cid)).size,7);
  assert.deepEqual(a.filter(x=>x.status==="grc721-candidate").map(x=>x.kind),["hen","cow","land","facility","tool","vehicle"]);
  assert.deepEqual(a.filter(x=>x.status==="entitlement").map(x=>x.kind),["cosmetic"]);
  const one=buildToken(out,"1",hen),two=buildToken(out,"2",hen);
  assert.equal(one.image,two.image);assert.notEqual(one.metadata_uri,two.metadata_uri);
  assert.equal(one.metadata_uri,"ipfs://"+rawCid(readFileSync(join(out,"token-1.json"))).cid);
  assert.deepEqual(buildToken(out,"1",hen),one);
 }finally{rmSync(out,{recursive:true,force:true});}
});
