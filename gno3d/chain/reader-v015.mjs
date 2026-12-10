import {createRpc,validAddress,GROW_REALM} from "./gno-rpc.mjs";
import {parseGrowAmount,GROW_MAX} from "./grow-contract.mjs";
import {WORLD_V015_REALM,parseProfessionStart,parseGrowPackCatalog,parseCosmeticPortfolio,candidateReleaseReady} from "./onboarding-v015.mjs";
import {reviewPack} from "./pack-checkout-v015.mjs";
function invalid(){throw Error("Invalid V0.1.5 chain read");}
export function decodeCandidateString(raw){
 const m=/^\(("(?:[^"\\]|\\.)*") string\)$/s.exec(String(raw).trim());
 if(!m)invalid();
 try{return JSON.parse(m[1]);}catch{invalid();}
}
function address(raw){
 const m=/^\((?:"(g1[02-9ac-hj-np-z]{38})"|(g1[02-9ac-hj-np-z]{38})) address\)$/.exec(String(raw).trim());
 if(!m)invalid();return m[1]||m[2];
}
export function parseCandidateMetadata(raw,collection,id){
 const obj=JSON.parse(decodeCandidateString(raw));
 if(!obj||obj.properties?.collection!==collection||typeof obj.name!=="string"||typeof obj.image!=="string"||obj.image.length>1000000)invalid();
 if(collection==="GH_CHAR"){
  if(obj.properties.transferable!==false||String(obj.properties.token_id)!==String(id)||!/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(obj.image))invalid();
 }else if(collection==="GH_COS"){
  if(!/^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+={0,2}$/.test(obj.image)||typeof obj.properties.transferable!=="boolean")invalid();
 }else invalid();
 return {name:obj.name,image:obj.image,properties:obj.properties};
}
export function createCandidateReader({rpc=createRpc(),verifiedWorldActor=null,readiness=async()=>null}={}){
 const query=(fn,arg)=>rpc.queryRealm(WORLD_V015_REALM,fn,arg);
 const string=(fn,arg)=>query(fn,arg).then(decodeCandidateString);
 const checkOwner=owner=>{if(!validAddress(owner))invalid();};
 return {
  async profile(owner){
   checkOwner(owner);await rpc.status();
   const [profession,catalog,wardrobe,id]=await Promise.all([
    string("ProfessionStartState",owner).then(parseProfessionStart),
    string("GrowPackCatalog").then(parseGrowPackCatalog),
    string("CosmeticPortfolio",owner).then(parseCosmeticPortfolio),
    query("CharacterNFTID",owner)
   ]);
   const match=/^\((\d+) int\)$/.exec(id.trim());
   if(!match||Number(match[1])>1000000000||wardrobe.created!==(Number(match[1])>0)||wardrobe.created===(profession.state==="uncreated"))invalid();
   return {profession,catalog,wardrobe,characterId:Number(match[1])};
  },
  async metadata(collection,id){
   if(!Number.isSafeInteger(id)||id<1||id>1000000000||!["GH_CHAR","GH_COS"].includes(collection))invalid();
   return parseCandidateMetadata(await query(collection==="GH_CHAR"?"CharacterNFTMetadataJSON":"CosmeticMetadataJSON",id),collection,id);
  },
  async quote(owner,id){
   checkOwner(owner);await rpc.status();
   const ready=await readiness();
   if(!candidateReleaseReady(ready)||!validAddress(verifiedWorldActor)||verifiedWorldActor===owner)throw Error("Verified World actor and live release required");
   const [catalog,terms,treasury,preview,receipt,balance,allowance]=await Promise.all([
    string("GrowPackCatalog"),string("GrowPackTerms",id),query("GrowPackTreasury").then(address),
    string("GrowPackPreview",[owner,id]),string("GrowPackReceipt",[owner,id]),
    rpc.queryRealm(GROW_REALM,"BalanceOf",owner).then(x=>parseGrowAmount(x,GROW_MAX)),
    rpc.queryRealm(GROW_REALM,"Allowance",[owner,verifiedWorldActor]).then(x=>parseGrowAmount(x,GROW_MAX))
   ]);
   if(treasury===verifiedWorldActor)invalid();
   return reviewPack({catalog,terms,id,owner,treasury,preview,receipt,balance,allowance,readiness:ready});
  }
 };
}
