// User-facing copy for the locked wallet state; signing still requires Adena.
export function isWalletLocked(value){
 const raw=String(value?.message??value??"");
 return value?.walletType==="WALLET_LOCKED"||value?.code===2000||/\bWALLET_LOCKED\b|Adena is Locked|Unlock Adena|\[\s*(?:[A-Z0-9_]+\s*\/\s*)?2000\s*\]|^\s*2000\s*$/i.test(raw);
}
export function workshopWalletMessage(value){const raw=String(value?.message??value??"");return isWalletLocked(value)?{locked:true,text:"Open Adena and unlock your wallet, then reconnect."}:{locked:false,text:raw};}
export function questWalletMessage(value){
 const raw=String(value?.message??value??"");
 return isWalletLocked(value)?{locked:true,title:"Your wallet is locked",text:"Unlock Adena to see village requests."}:{locked:false,text:raw.replace(/\s*\[[A-Z0-9_]+\s*\/\s*(?:\d+|unknown)\]/gi,"").trim()};
}
// UI-only error copy. Never treats an uncertain approval as failed or safe to resend.
export function sessionFeedback(error){
 const raw=String(error?.message??error??"");
 if(isWalletLocked(error))return "Unlock Adena, then check your session before trying again.";
 if(/InsufficientFee|fee rejected|network fee/i.test(raw))return "Adena rejected or could not verify the fee. Check the original request and network fee before trying again.";
 if(/wallet account changed|original Adena account/i.test(raw))return "Your wallet account changed. Return to the original Adena account and check the session.";
 if(/wrong or unsynced|connect Adena to Onyx/i.test(raw))return "Check that Adena is connected to Onyx and the network is synced.";
 return "Session request needs checking. Open Adena Activity and Manage Sessions before trying again. Do not resend an unresolved request.";
}
