// Native Adena transport ported from ntfound-dev/appkit-adapter-gno
// src/native-adena.mjs at 73d358b72742596992c133e4cfbf863c853af4ca.
// No AppKit runtime dependency, custody, RPC broadcast or gameplay policy.
export function nativeWalletError(response, fallback="Adena request failed.") {
 const type=typeof response?.type==="string"&&/^[A-Z0-9_]{1,64}$/.test(response.type)?response.type:"UNKNOWN";
 const code=Number.isSafeInteger(response?.code)?String(response.code):"unknown";
 const safe=value=>typeof value==="string"?value.replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,180):"";
 const details=[...new Set([safe(response?.message),safe(response?.data?.error),safe(response?.data?.error?.message)].filter(Boolean))];
 const error=Error(fallback+" ["+type+" / "+code+"]"+(details.length?" "+details.join(" — "):""));
 error.walletType=type;return error;
}
export async function readNative(operation,ms,message) {
 let timer;
 try{return await Promise.race([operation(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms);})]);}
 finally{clearTimeout(timer);}
}
export function requestNativeProof(wallet,{signer,data,purpose}) {
 if(typeof wallet?.SignArbitrary!=="function")throw Error("Update Adena: SignArbitrary unavailable");
 return wallet.SignArbitrary({signer,data,purpose});
}
