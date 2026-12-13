import {createHash,randomBytes} from "node:crypto";
import {playerRealm,activePlayerRealm} from "./player-realms.mjs";
import {PLAYER_AUTH_CHAIN,PLAYER_AUTH_PURPOSE,playerProofFailure} from "./player-proof.mjs";
import {createRpc} from "../app/chain/gno-rpc.mjs";
import {parseCharacter} from "../app/chain/character-v012.mjs";
export const AUTH_CHALLENGE_TTL=300,PLAYER_SESSION_TTL=3600;
const authFailure=(code,message)=>Object.assign(Error(message),{code});
const validToken=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{43}$/.test(v);
const validWallet=v=>typeof v==="string"&&/^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(v);
const random=()=>randomBytes(32).toString("base64url");
const hash=v=>createHash("sha256").update(v).digest("hex");
function prefix(environment){if(!["production","preview","test"].includes(environment))throw Error("Invalid authentication environment");return "growhaven:player-auth:"+environment+":";}
function safeOrigin(origin){try{return typeof origin==="string"&&origin.length<=256&&new URL(origin).origin===origin&&origin.startsWith("https://");}catch{return false;}}
const key=(env,kind,id)=>prefix(env)+kind+":"+hash(id);
export async function readPlayerCharacter(wallet,realm=playerRealm("v013"),rpc=createRpc((url,options)=>fetch(url,{...options,signal:AbortSignal.timeout(5000)}))){
 if(!activePlayerRealm(realm))throw authFailure("REALM_UNAVAILABLE","Player realm unavailable");
 let p;
 try{const status=await rpc.status();if(status.chainId!==PLAYER_AUTH_CHAIN||!Number.isSafeInteger(status.height)||status.height<1)throw Error("Wrong or unavailable network");
 p=parseCharacter(await rpc.queryRealm(realm,"CharacterProfile",wallet),wallet);}
 catch{throw authFailure("PROFILE_UNAVAILABLE","Player profile temporarily unavailable");}
 if(!p)throw authFailure("CHARACTER_MISSING","Create your character first");
 return {realm,playerId:p.id,wallet,username:p.username};
}
// Internal server primitives. Public routes must add source rate limiting,
// same-origin checks, bounded input and HttpOnly session cookies.
export async function beginPlayerAuth({wallet,origin,environment,store,world="v013"}){
 if(!validWallet(wallet)||!safeOrigin(origin)||typeof store!=="function")throw authFailure("AUTH_INVALID","Invalid authentication request");
 const realm=playerRealm(world);if(!realm)throw authFailure("REALM_UNAVAILABLE","Player realm unavailable");
 const nonce=random(),data="Sign in to Growhaven ("+world+"). No transaction or wallet permission is granted. Nonce: "+nonce;
 const record={wallet,origin,data,realm};
 if(await store(["SET",key(environment,"challenge",nonce),JSON.stringify(record),"EX",AUTH_CHALLENGE_TTL,"NX"])!=="OK")throw Error("Challenge unavailable");
 return {nonce,signer:wallet,data,purpose:PLAYER_AUTH_PURPOSE,world};
}
export async function finishPlayerAuth({nonce,origin,proof,environment,store,readCharacter=readPlayerCharacter}){
 if(!validToken(nonce)||!safeOrigin(origin)||typeof store!=="function")throw authFailure("AUTH_INVALID","Invalid authentication request");
 const k=key(environment,"challenge",nonce),raw=await store(["GET",k]);
 if(typeof raw!=="string")throw authFailure("CHALLENGE_EXPIRED","Challenge expired");
 const challenge=JSON.parse(raw);
 if(challenge.origin!==origin||!activePlayerRealm(challenge.realm)||!validWallet(challenge.wallet))throw authFailure("PROOF_INVALID","Invalid wallet proof");
 const failure=playerProofFailure(proof,challenge);if(failure)throw authFailure(failure,"Invalid wallet proof");
 // Read the committed profile before atomically consuming the verified challenge.
 // Temporary RPC failures cannot burn a valid nonce; only one session can win.
 const character=await readCharacter(challenge.wallet,challenge.realm);
 if(character?.realm!==challenge.realm||character.wallet!==challenge.wallet||!Number.isSafeInteger(character.playerId)||character.playerId<1||character.playerId>1000000000)throw authFailure("PROFILE_UNAVAILABLE","Invalid character");
 const consumed=await store(["EVAL",'if redis.call("GET",KEYS[1])~=ARGV[1] then return 0 end redis.call("DEL",KEYS[1]) return 1',1,k,raw]);
 if(consumed!==1)throw authFailure("CHALLENGE_USED","Challenge already used");
 const id=random(),value={character,origin};
 if(await store(["SET",key(environment,"session",id),JSON.stringify(value),"EX",PLAYER_SESSION_TTL,"NX"])!=="OK")throw Error("Session unavailable");
 return {id,character};
}
export async function readPlayerSession({id,origin,environment,store}){
 if(!validToken(id)||!safeOrigin(origin)||typeof store!=="function")return null;
 const raw=await store(["GET",key(environment,"session",id)]);if(typeof raw!=="string")return null;
 const value=JSON.parse(raw);if(value.origin!==origin||!activePlayerRealm(value.character?.realm))return null;return {id,character:value.character};
}
export async function revokePlayerSession({id,environment,store}){
 if(validToken(id)&&typeof store==="function")await store(["DEL",key(environment,"session",id)]);
}
