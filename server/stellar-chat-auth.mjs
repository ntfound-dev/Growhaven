import {createHash,createPublicKey,randomBytes,verify} from 'node:crypto';
import {stellarChatMessage} from '../app/chain/stellar-chat-message.mjs';
import {chatText} from '../app/village/chat-protocol.mjs';
const hash=value=>createHash('sha256').update(value).digest('hex');
const tokenValid=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
// Decode and checksum the classic Ed25519 StrKey. Proving one key is not
// proof of full control of a multisig account.
export function stellarPublicKey(address){
 if(typeof address!=='string'||!/^G[A-Z2-7]{55}$/.test(address))throw Error('Invalid key');
 let bits=0,acc=0;const bytes=[];
 for(const ch of address){acc=(acc<<5)|alphabet.indexOf(ch);bits+=5;if(bits>=8){bits-=8;bytes.push((acc>>bits)&255);}}
 const b=Buffer.from(bytes);if(b.length!==35||b[0]!==48)throw Error('Invalid key');
 let crc=0;for(const value of b.subarray(0,33)){crc^=value<<8;for(let i=0;i<8;i++)crc=((crc<<1)^((crc&0x8000)?0x1021:0))&0xffff;}
 if(b.readUInt16LE(33)!==crc)throw Error('Invalid checksum');
 return createPublicKey({key:Buffer.concat([Buffer.from('302a300506032b6570032100','hex'),b.subarray(1,33)]),format:'der',type:'spki'});
}
export function verifyStellarChatSignature(account,message,signature){
 try{
  if(typeof signature!=='string'||!(/^[0-9a-fA-F]{128}$|^[A-Za-z0-9+/]{86}==$/.test(signature)))return false;
  const hex=/^[0-9a-fA-F]{128}$/.test(signature),bytes=Buffer.from(signature,hex?'hex':'base64');
  if(bytes.length!==64||(!hex&&bytes.toString('base64')!==signature))return false;
  return verify(null,createHash('sha256').update('Stellar Signed Message:\n'+message,'utf8').digest(),stellarPublicKey(account),bytes);
 }catch{return false;}
}
const scope=(namespace,token)=>{if(!tokenValid(token)||!/^growhaven:presence:(production|preview):stellar-testnet-v1:(farmer|rancher|chef|craftsman|village)$/.test(namespace))throw Error('Invalid chat scope');return namespace+':chat:'+hash(token);};
const challengeKey=(namespace,token,nonce)=>scope(namespace,token)+':challenge:'+nonce;
const sessionKey=(namespace,token)=>scope(namespace,token)+':session';
export async function beginStellarChat({namespace,token,origin,role,account,store}){
 stellarPublicKey(account);const nonce=randomBytes(32).toString('hex'),message=stellarChatMessage({origin,role,account,nonce});
 const record=JSON.stringify({origin,role,account,nonce});
 if(await store(['SET',challengeKey(namespace,token,nonce),record,'EX',180,'NX'])!=='OK')throw Error('Challenge unavailable');
 return {nonce,message};
}
export async function finishStellarChat({namespace,token,origin,role,nonce,signature,store}){
 if(!tokenValid(nonce))throw Error('Invalid nonce');
 const key=challengeKey(namespace,token,nonce),raw=await store(['GET',key]);if(typeof raw!=='string')throw Error('Expired challenge');
 const data=JSON.parse(raw);
 if(data.origin!==origin||data.role!==role||data.nonce!==nonce||!verifyStellarChatSignature(data.account,stellarChatMessage(data),signature))throw Error('Invalid proof');
 // Atomic compare-and-delete prevents replay of concurrent valid finishes.
 if(await store(['EVAL','if redis.call("GET",KEYS[1])~=ARGV[1] then return 0 end redis.call("DEL",KEYS[1]) return 1',1,key,raw])!==1)throw Error('Challenge used');
 const label='Key '+hash(data.account).slice(0,16);
 if(await store(['SET',sessionKey(namespace,token),JSON.stringify({origin,label}),'EX',900])!=='OK')throw Error('Session unavailable');
 return {label};
}
export async function stellarChatText({namespace,token,origin,text,store}){
 const clean=chatText(text);if(!clean||Array.from(clean).length>72)return null;
 const raw=await store(['GET',sessionKey(namespace,token)]);if(typeof raw!=='string')return null;
 const session=JSON.parse(raw);if(session.origin!==origin||!/^Key [a-f0-9]{16}$/.test(session.label))return null;
 return chatText(session.label+': '+clean);
}
export async function revokeStellarChat({namespace,token,store}){await store(['DEL',sessionKey(namespace,token)]);}
