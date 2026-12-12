// Explicit approval only. No transaction signing or broadcast fallback.
export async function signPlayerChallenge(challenge,{wallet=globalThis.adena}={}){
 if(typeof wallet?.SignArbitrary!=="function")throw Error("Update Adena to verify your player identity.");
 if(!challenge||typeof challenge.signer!=="string"||typeof challenge.data!=="string"||challenge.purpose!=="growhaven/auth/SignIn")throw Error("Invalid player challenge");
 const result=await wallet.SignArbitrary({signer:challenge.signer,data:challenge.data,purpose:challenge.purpose});
 const proof=result?.data;
 if(result?.status!=="success"||result.code!==0||!proof?.signed||!proof.signature)throw Error("Wallet verification was not approved.");
 return proof;
}
