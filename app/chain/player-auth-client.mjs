// Explicit approval only. No transaction signing or broadcast fallback.
export async function signPlayerChallenge(challenge,{wallet=globalThis.adena}={}){
 if(typeof wallet?.SignArbitrary!=="function")throw Error("Update Adena to verify your player identity.");
 if(!challenge||typeof challenge.signer!=="string"||typeof challenge.data!=="string"||challenge.purpose!=="growhaven/auth/SignIn")throw Error("Invalid player challenge");
 const result=await wallet.SignArbitrary({signer:challenge.signer,data:challenge.data,purpose:challenge.purpose});
 const proof=result?.data;
 if(result?.status!=="success"||result.code!==0||!proof?.signed||!proof.signature)throw Error("Wallet verification was not approved.");
 return proof;
}

async function authRequest(body,fetcher){
 const response=await fetcher("/api/player-auth",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 const value=await response.json();if(!response.ok)throw Error(value.error??"Player verification unavailable");return value;
}
// Call only after an explicit user action; never from an animation or heartbeat.
export async function verifyPlayerIdentity(walletAddress,{fetcher=fetch,wallet=globalThis.adena,world="v013"}={}){
 const challenge=await authRequest({op:"begin",wallet:walletAddress,world},fetcher);
 if(challenge.signer!==walletAddress||challenge.world!==world||!/^[A-Za-z0-9_-]{43}$/.test(challenge.nonce??"")||challenge.data!=="Sign in to Growhaven ("+world+"). No transaction or wallet permission is granted. Nonce: "+challenge.nonce)throw Error("Player challenge account mismatch");
 const proof=await signPlayerChallenge(challenge,{wallet});
 return (await authRequest({op:"finish",nonce:challenge.nonce,proof},fetcher)).character;
}
export async function playerIdentityStatus(walletAddress,{world="v013",fetcher=fetch}={}){return (await authRequest({op:"status",wallet:walletAddress,world},fetcher)).character;}
export async function endPlayerIdentity(fetcher=fetch){return (await authRequest({op:"logout"},fetcher)).character;}
