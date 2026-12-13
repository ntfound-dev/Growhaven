import {createHash,createPublicKey,verify} from "node:crypto";
const alphabet="qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const generators=[0x3b6a57b2,0x26508e6d,0x1ea119fa,0x3d4233dd,0x2a1462b3];
const halfOrder=BigInt("0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0");
export const PLAYER_AUTH_PURPOSE="growhaven/auth/SignIn";
export const PLAYER_AUTH_CHAIN="onyx-1";
export function gnoKeyAddress(key){
 if(!Buffer.isBuffer(key)||key.length!==33||![2,3].includes(key[0]))throw Error("Invalid public key");
 const bytes=createHash("ripemd160").update(createHash("sha256").update(key).digest()).digest();
 const words=[];let acc=0,bits=0;
 for(const byte of bytes){acc=(acc<<8)|byte;bits+=8;while(bits>=5){bits-=5;words.push((acc>>>bits)&31);}}
 if(bits)words.push((acc<<(5-bits))&31);
 let chk=1;for(const word of [3,0,7,...words,0,0,0,0,0,0]){const top=chk>>>25;chk=((chk&0x1ffffff)<<5)^word;for(let i=0;i<5;i++)if((top>>>i)&1)chk^=generators[i];}
 chk^=1;return "g1"+[...words,...Array.from({length:6},(_,i)=>(chk>>>(5*(5-i)))&31)].map(i=>alphabet[i]).join("");
}
function ordered(value){if(Array.isArray(value))return value.map(ordered);if(value&&typeof value==="object")return Object.fromEntries(Object.keys(value).sort().map(k=>[k,ordered(value[k])]));return value;}
export function signBytes(doc){return Buffer.from(JSON.stringify(ordered(doc)).replace(/[<>&]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0")),"utf8");}
export function playerSignDoc({wallet,origin,data}){
 return {chain_id:PLAYER_AUTH_CHAIN,account_number:"0",sequence:"0",fee:{amount:[],gas:"0"},msgs:[{type:"sign/MsgSignData",value:{signer:wallet,data,origin,purpose:PLAYER_AUTH_PURPOSE}}],memo:""};
}
function strictBase64(value,length){
 if(typeof value!=="string"||value.length!==Math.ceil(length/3)*4)throw Error("Invalid proof bytes");
 const bytes=Buffer.from(value,"base64");if(bytes.length!==length||bytes.toString("base64")!==value)throw Error("Invalid proof encoding");return bytes;
}
// Only fixed diagnostic codes leave this verifier. Never log proof contents.
export function playerProofFailure(proof,expected){
 try{
  const message=proof?.signed?.msgs?.[0],value=message?.value;
  if(message?.type==="sign/MsgSignData"&&value&&value.origin===undefined&&value.purpose===undefined)return "PROOF_LEGACY";
  const doc=playerSignDoc(expected),bytes=signBytes(doc);
  if(!proof?.signed||!signBytes(proof.signed).equals(bytes))return "PROOF_DOCUMENT";
  if(proof.signature?.pubKey?.typeUrl!=="/tm.PubKeySecp256k1")return "PROOF_KEY_TYPE";
  const key=strictBase64(proof.signature.pubKey.value,33),sig=strictBase64(proof.signature.signature,64);
  if(gnoKeyAddress(key)!==expected.wallet)return "PROOF_SIGNER";
  if(BigInt("0x"+sig.subarray(32).toString("hex"))>halfOrder)return "PROOF_HIGH_S";
  const publicKey=createPublicKey({key:Buffer.concat([Buffer.from("3036301006072a8648ce3d020106052b8104000a032200","hex"),key]),format:"der",type:"spki"});
  return verify("sha256",bytes,{key:publicKey,dsaEncoding:"ieee-p1363"},sig)?null:"PROOF_SIGNATURE";
 }catch{return "PROOF_ENCODING";}
}
export function verifyPlayerProof(proof,expected){return playerProofFailure(proof,expected)===null;}
