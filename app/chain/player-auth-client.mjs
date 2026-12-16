import {requestNativeProof} from "./native-adena.mjs";
// Explicit approval only. No transaction signing or broadcast fallback.
export const PLAYER_SIGN_TIMEOUT_MS=60000;
const authError=(code,message)=>Object.assign(Error(message),{code});
async function boundedSignature(request,timeoutMs){
 let timer;
 try{return await Promise.race([Promise.resolve().then(request),new Promise((_,reject)=>{timer=setTimeout(()=>reject(authError("SIGN_TIMEOUT","Adena did not return the signed message.")),timeoutMs);})]);}
 finally{clearTimeout(timer);}
}
export async function signPlayerChallenge(challenge,{wallet=globalThis.adena,timeoutMs=PLAYER_SIGN_TIMEOUT_MS}={}){
 if(typeof wallet?.SignArbitrary!=="function")throw Error("Update Adena to verify your player identity.");
 if(!challenge||typeof challenge.signer!=="string"||typeof challenge.data!=="string"||challenge.purpose!=="growhaven/auth/SignIn")throw Error("Invalid player challenge");
 const result=await boundedSignature(()=>requestNativeProof(wallet,{signer:challenge.signer,data:challenge.data,purpose:challenge.purpose}),timeoutMs);
 const proof=result?.data;
 if(result?.status!=="success"||result.code!==0||!proof?.signed||!proof.signature)throw authError("SIGN_NOT_APPROVED","Wallet verification was not approved.");
 // Adena <= 1.23.x signs a document without the origin/purpose binding.
 const message=proof.signed?.msgs?.[0],value=message?.value;
 if(message?.type==="sign/MsgSignData"&&value&&value.origin===undefined&&value.purpose===undefined)throw authError("WALLET_UPDATE_REQUIRED","Update Adena to version 1.24.0 or later.");
 return proof;
}

async function authRequest(body,fetcher){
 const response=await fetcher("/api/player-auth",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(18000)});
 const value=await response.json();if(!response.ok)throw authError(value.code==="WALLET_UPDATE_REQUIRED"?value.code:"AUTH_REQUEST_FAILED",value.error??"Player verification unavailable");return value;
}
// Call only after an explicit user action; never from an animation or heartbeat.
export async function verifyPlayerIdentity(walletAddress,{fetcher=fetch,wallet=globalThis.adena,world="v013",timeoutMs=PLAYER_SIGN_TIMEOUT_MS,onPhase=()=>{}}={}){
 onPhase("preparing");const challenge=await authRequest({op:"begin",wallet:walletAddress,world},fetcher);
 if(challenge.signer!==walletAddress||challenge.world!==world||!/^[A-Za-z0-9_-]{43}$/.test(challenge.nonce??"")||challenge.data!=="Sign in to Growhaven ("+world+"). No transaction or wallet permission is granted. Nonce: "+challenge.nonce)throw Error("Player challenge account mismatch");
 onPhase("signing");const proof=await signPlayerChallenge(challenge,{wallet,timeoutMs});
 onPhase("confirming");
 try{return (await authRequest({op:"finish",nonce:challenge.nonce,proof},fetcher)).character;}
 catch(error){if(error?.code==="WALLET_UPDATE_REQUIRED")throw error;throw authError("CONFIRM_FAILED","Could not confirm the signed message with Growhaven.");}
}
export async function playerIdentityStatus(walletAddress,{world="v013",fetcher=fetch}={}){return (await authRequest({op:"status",wallet:walletAddress,world},fetcher)).character;}
export async function endPlayerIdentity(fetcher=fetch){return (await authRequest({op:"logout"},fetcher)).character;}
