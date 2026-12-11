import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {resolve,join} from "node:path";
import {fileURLToPath} from "node:url";
import {ASSET_CATALOG} from "../../../app/market/asset-catalog.mjs";
import {tokenId,parseAssetMetadata,metadataForToken} from "../../../app/market/nft-metadata.mjs";
const root=fileURLToPath(new URL("../../../app/",import.meta.url));
export function rawCid(bytes){
 // CIDv1, raw codec (0x55), sha2-256 multihash (0x12, length 32).
 const binary=Buffer.concat([Buffer.from([1,0x55,0x12,0x20]),createHash("sha256").update(bytes).digest()]);
 let bits=0,acc=0,out="b";const alphabet="abcdefghijklmnopqrstuvwxyz234567";
 for(const byte of binary){acc=(acc<<8)|byte;bits+=8;while(bits>=5){bits-=5;out+=alphabet[(acc>>>bits)&31];}}
 if(bits)out+=alphabet[(acc<<(5-bits))&31];
 return {cid:out,binary};
}
function varint(n){
 if(!Number.isSafeInteger(n)||n<0)throw Error("Invalid CAR length");
 const bytes=[];while(n>=128){bytes.push(n%128+128);n=Math.floor(n/128);}bytes.push(n);return Buffer.from(bytes);
}
export function rawCar(bytes){
 const {cid,binary}=rawCid(bytes);
 // CARv1 DAG-CBOR header {"roots":[CID-link],"version":1}.
 // tag 42 followed by byte string: identity prefix 0 then CID bytes.
 const header=Buffer.concat([Buffer.from([0xa2,0x65]),Buffer.from("roots"),Buffer.from([0x81,0xd8,0x2a,0x58,37,0]),binary,Buffer.from([0x67]),Buffer.from("version"),Buffer.from([1])]);
 const block=Buffer.concat([binary,bytes]);
 return {cid,car:Buffer.concat([varint(header.length),header,varint(block.length),block])};
}
export function buildArtwork(out){
 mkdirSync(out,{recursive:true});const assets=[];
 for(const item of ASSET_CATALOG){
  const bytes=readFileSync(join(root,item.image.slice(2)));const {cid,car}=rawCar(bytes);
  writeFileSync(join(out,item.kind+".car"),car);assets.push({kind:item.kind,status:item.status,cid,image:"ipfs://"+cid});
 }
 writeFileSync(join(out,"artwork.json"),JSON.stringify({version:1,publication:"not verified",assets},null,2)+"\n");
 return assets;
}
export function buildToken(out,id,response){
 id=tokenId(id);const parsed=parseAssetMetadata(response);if(!parsed)throw Error("Missing NFT");
 const item=ASSET_CATALOG.find(a=>a.kind===parsed.kind);const artwork=rawCar(readFileSync(join(root,item.image.slice(2))));
 const metadata=metadataForToken(id,response,artwork.cid);
 const bytes=Buffer.from(JSON.stringify(metadata,null,2)+"\n");const block=rawCar(bytes);
 mkdirSync(out,{recursive:true});writeFileSync(join(out,parsed.kind+".car"),artwork.car);
 writeFileSync(join(out,"token-"+id+".json"),bytes);writeFileSync(join(out,"token-"+id+".car"),block.car);
 return {token_id:id,metadata_uri:"ipfs://"+block.cid,image:metadata.image,publication:"not verified; input response must be independently verified"};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [mode,out,id,source,...rest]=process.argv.slice(2);
 if(!out||rest.length||!["artwork","token"].includes(mode)||(mode==="artwork"&&(id||source))||(mode==="token"&&(!id||!source)))throw Error("Usage: node tools/script/assets/nft-ipfs.mjs artwork OUT | token OUT ID QEval_RESPONSE_FILE");
 console.log(JSON.stringify(mode==="artwork"?buildArtwork(resolve(out)):buildToken(resolve(out),id,readFileSync(source,"utf8")),null,2));
}
