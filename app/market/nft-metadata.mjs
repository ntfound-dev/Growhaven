import {assetArtwork} from "./asset-catalog.mjs";
export const CANONICAL_NFT_REALM="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full";
export function tokenId(value){
 if(typeof value!=="string"||!/^[1-9][0-9]{0,9}$/.test(value)||Number(value)>1000000000)throw Error("Invalid NFT ID");
 return value;
}
export function parseAssetMetadata(text){
 if(typeof text!=="string")throw Error("Invalid metadata response");
 const m=/^\("([^"\\]*)" string\)$/.exec(text.trim());
 if(!m)throw Error("Invalid metadata response");
 if(m[1]==="missing")return null;
 const p=m[1].split("|");
 if(p.length!==6||p[0]!=="v1"||!["hen","cow"].includes(p[1]))throw Error("Unsupported metadata");
 const expected=p[1]==="hen"?["1","1 corn","60","2 eggs"]:["1","2 corn","120","2 milk,1 fertilizer"];
 if(!expected.every((v,i)=>p[i+2]===v))throw Error("Unexpected production traits");
 return Object.freeze({kind:p[1],level:Number(p[2]),feed:p[3],seconds:Number(p[4]),output:p[5]});
}
export function metadataForToken(id,text,imageCid){
 id=tokenId(id);const m=parseAssetMetadata(text);if(!m)throw Error("NFT does not exist in supplied response");
 if(typeof imageCid!=="string"||!/^bafkrei[a-z2-7]{52}$/.test(imageCid))throw Error("Invalid raw artwork CID");
 const art=assetArtwork(m.kind);
 return {name:"Growhaven "+art.name+" #"+id,description:"Growhaven productive "+m.kind+". Class artwork; production and ownership are governed by the realm.",
  image:"ipfs://"+imageCid,properties:{schema:"growhaven.productive.v1",chain_id:"onyx-1",realm:CANONICAL_NFT_REALM,token_id:id},
  attributes:[{trait_type:"Kind",value:m.kind},{trait_type:"Level",value:m.level},{trait_type:"Feed",value:m.feed},{trait_type:"Production seconds",value:m.seconds},{trait_type:"Output",value:m.output}]};
}
