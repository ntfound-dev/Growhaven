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

// Network errors have player-friendly recovery copy, not raw provider responses.
export function walletNetworkFeedback(error){
 switch(error?.walletType){
  case "WRONG_NETWORK":return {title:"Switch to Onyx testnet",text:error.chainId==="dev"?"Adena is on a development network. Switch to Onyx to play.":"Adena is on another network. Switch to Onyx to play.",button:"Switch network"};
  case "SWITCH_NETWORK_REJECTED":return {title:"Network not changed",text:"Growhaven uses Onyx testnet. You can switch whenever you are ready.",button:"Switch network"};
  case "NETWORK_SWITCH_UNAVAILABLE":return {title:"Select your main wallet",text:"If a session account is selected, choose your main account in Adena and try again. You can also change the network in Adena settings.",button:"Try again"};
  case "UNADDED_NETWORK":return {title:"Add Onyx testnet",text:"Add Onyx to your networks in Adena settings, then try again.",button:"Try again"};
  case "NOT_INITIALIZED_NETWORK":return {title:"Set up Onyx testnet",text:"Open Adena and finish setting up Onyx, then try again.",button:"Try again"};
  default:return null;
 }
}

// Entry errors must distinguish read-only chain failures from wallet approvals.
// Only fixed, player-safe messages are rendered; never display RPC payloads or account data.
export function entryReadFeedback(error,stage){
 const raw=String(error?.message??error??"");
 if(stage==="network")return {title:"Onyx connection unavailable",text:"Your wallet account was read. The testnet connection could not be verified.",button:"Retry network",code:"ONYX-NETWORK",readOnly:true};
 if(stage==="profile"){
  const transport=error?.code==="RPC_READ_FAILED"||/RPC|fetch|timeout|timed out|network/i.test(raw);
  return {title:transport?"Farm connection unavailable":"Farm data could not be loaded",text:transport?"Your wallet is connected, but Onyx did not return the farm data.":"Your wallet is connected, but the farm data could not be verified. Your character and assets have not been changed.",button:"Retry farm",code:transport?"ONYX-PROFILE-READ":"ONYX-PROFILE-VERIFY",readOnly:true};
 }
 if(/network read timed out/i.test(raw))return {title:"Adena network read timed out",text:"Open Adena and check its selected network. Then retry the wallet read.",button:"Retry wallet read",code:"ADENA-NETWORK-TIMEOUT",readOnly:true};
 if(/account read timed out/i.test(raw)||error?.walletType==="NETWORK_TIMEOUT")return {title:"Adena account unavailable",text:"Open Adena and check that your account and balance load.",button:"Retry wallet read",code:"ADENA-ACCOUNT-READ",readOnly:true};
 if(/browser wallet is required/i.test(raw))return {title:"Adena is not available",text:"Open Growhaven in a browser with the Adena extension enabled.",button:"Connect wallet",code:"ADENA-MISSING",readOnly:false};
 if(/connection decision|network switch timed out/i.test(raw))return {title:"Check your Adena request",text:"Resolve the existing wallet popup before reconnecting.",button:"Retry wallet read",code:"ADENA-APPROVAL-UNKNOWN",readOnly:true};
 return null;
}
