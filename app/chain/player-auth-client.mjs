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
 const result=await boundedSignature(()=>wallet.SignArbitrary({signer:challenge.signer,data:challenge.data,purpose:challenge.purpose}),timeoutMs);
 const proof=result?.data;
 if(result?.status!=="success"||result.code!==0||!proof?.signed||!proof.signature)throw authError("SIGN_NOT_APPROVED","Wallet verification was not approved.");
 return proof;
}

async function authRequest(body,fetcher){
 const response=await fetcher("/api/player-auth",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 const value=await response.json();if(!response.ok)throw Error(value.error??"Player verification unavailable");return value;
}
// Call only after an explicit user action; never from an animation or heartbeat.
export async function verifyPlayerIdentity(walletAddress,{fetcher=fetch,wallet=globalThis.adena,world="v013",timeoutMs=PLAYER_SIGN_TIMEOUT_MS,onPhase=()=>{}}={}){
 onPhase("preparing");const challenge=await authRequest({op:"begin",wallet:walletAddress,world},fetcher);
 if(challenge.signer!==walletAddress||challenge.world!==world||!/^[A-Za-z0-9_-]{43}$/.test(challenge.nonce??"")||challenge.data!=="Sign in to Growhaven ("+world+"). No transaction or wallet permission is granted. Nonce: "+challenge.nonce)throw Error("Player challenge account mismatch");
 onPhase("signing");const proof=await signPlayerChallenge(challenge,{wallet,timeoutMs});
 onPhase("confirming");
 try{return (await authRequest({op:"finish",nonce:challenge.nonce,proof},fetcher)).character;}
 catch(error){throw authError("CONFIRM_FAILED","Could not confirm the signed message with Growhaven.");}
}
export async function playerIdentityStatus(walletAddress,{world="v013",fetcher=fetch}={}){return (await authRequest({op:"status",wallet:walletAddress,world},fetcher)).character;}
export async function endPlayerIdentity(fetcher=fetch){return (await authRequest({op:"logout"},fetcher)).character;}
