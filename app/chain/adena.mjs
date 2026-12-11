import {GNO_CHAIN_ID,validAddress,validRealm,normalizeHash} from "./gno-rpc.mjs";
import {farmCommand} from "./contract.mjs";
const functions=Object.freeze({claim:"Claim",plant:"Plant",water:"Water",harvest:"Harvest",buySeed:"BuySeed",sellWheat:"SellWheat"});
const walletErrors=Object.freeze({
 NOT_CONNECTED:"Connect Adena and approve this website first.",
 WALLET_LOCKED:"Unlock Adena and try again.",
 NO_ACCOUNT:"Open Adena and select a wallet account.",
 CONNECTION_REJECTED:"Connection was declined in Adena.",
 SWITCH_NETWORK_REJECTED:"Network switch was declined in Adena.",
 UNRESOLVED_TRANSACTION_EXISTS:"Resolve the existing Adena request first.",
 NETWORK_TIMEOUT:"Adena could not reach the network. Check its wallet balance and RPC.",
 TRANSACTION_REJECTED:"Transaction declined in Adena.",
 INVALID_FORMAT:"Adena rejected the transaction format.",
 ACCOUNT_MISMATCH:"Adena account does not match the transaction caller.",
 UNSUPPORTED_TYPE:"Adena does not support this transaction type.",
 NOT_INITIALIZED_NETWORK:"Initialize Onyx in Adena settings.",
 UNADDED_NETWORK:"Add the Onyx network to Adena.",
 UNEXPECTED_ERROR:"Adena reported an unexpected error."
});
function success(result) {
  if(result?.status!=="success"||result.code!==0){
    const type=typeof result?.type==="string"&&/^[A-Z0-9_]{1,64}$/.test(result.type)?result.type:"UNKNOWN";
    const code=Number.isSafeInteger(result?.code)?String(result.code):"unknown";
    const detail=typeof result?.message==="string"?result.message.replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,180):"";
    const description=Object.hasOwn(walletErrors,type)?walletErrors[type]:"Adena request failed.";
    const error=Error(description+" ["+type+" / "+code+"]"+(detail?" "+detail:""));error.walletType=type;throw error;
  }
  return result.data;
}
async function readWithTimeout(request,ms,message) {
  let timer;
  try {
    return await Promise.race([request(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms);})]);
  } finally {clearTimeout(timer);}
}
export function makeCall(account,realm,command) {
  if(!validAddress(account)||!validRealm(realm))throw Error("Invalid Gno account or realm");
  const c=farmCommand(command.action,command.plot);
  return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:functions[c.action],args:c.plot===undefined?[]:[String(c.plot)]}}]};
}
function wrongNetwork(chainId){const e=Error("Switch Adena to Onyx testnet (onyx-1)");e.walletType="WRONG_NETWORK";e.chainId=chainId;return e;}
export function createAdena(injected,{connectTimeout=60000,accountTimeout=20000,submitTimeout=90000,callBuilder=makeCall,preferExisting=false,injectionWaitMs=0,postConnectRetryMs=400}={}) {
  const getWallet=()=>injected??globalThis.adena;
  async function waitForWallet() {
    let wallet=getWallet();
    // Mobile extensions can inject after DOMContentLoaded.
    for(let waited=0;!wallet&&waited<injectionWaitMs;waited+=200){await new Promise(resolve=>setTimeout(resolve,200));wallet=getWallet();}
    return wallet;
  }
  // The network read is local to Adena and does not need a balance/RPC account query.
  async function networkInfo(wallet){
    if(typeof wallet?.GetNetwork!=="function")return null;
    try{const data=success(await readWithTimeout(()=>wallet.GetNetwork(),accountTimeout,"Adena network read timed out"));
      if(typeof data?.chainId!=="string"||!data.chainId)throw Error("Adena network could not be verified");
      return data.chainId;
    }catch(e){if(e.walletType==="NOT_CONNECTED")return null;throw e;}
  }
  async function accountInfo() {
    const wallet=await waitForWallet();
    if(!wallet||typeof wallet.GetAccount!=="function")throw Error("Adena browser wallet is required");
    const chainId=await networkInfo(wallet);
    if(chainId&&chainId!==GNO_CHAIN_ID)throw wrongNetwork(chainId);
    const data=success(await readWithTimeout(()=>wallet.GetAccount(),accountTimeout,"Adena account read timed out. Open the wallet, check that the account and balance load, then retry."));
    if(data?.chainId!==GNO_CHAIN_ID)throw wrongNetwork(data?.chainId);
    if(!validAddress(data.address))throw Error("Invalid wallet account");
    return {address:data.address,chainId:data.chainId,coins:typeof data.coins==="string"?data.coins:null};
  }
  async function account() {
    return (await accountInfo()).address;
  }
  // Never called by account(), resume(), or submit(). A user-initiated connect is required.
  async function requestSwitch(wallet,mismatch){
    if(typeof wallet.SwitchNetwork!=="function")throw mismatch;
    try{success(await readWithTimeout(()=>wallet.SwitchNetwork(GNO_CHAIN_ID),connectTimeout,"Adena network switch timed out. Check the original wallet request before trying again."));}
    catch(e){if(e.walletType==="UNSUPPORTED_TYPE"){e.walletType="NETWORK_SWITCH_UNAVAILABLE";throw e;}if(e.walletType!=="REDUNDANT_CHANGE_REQUEST")throw e;}
    // A success acknowledgement alone is not proof of a network change.
    try{await account();}catch(e){if(e.walletType!=="NOT_CONNECTED")throw e;}
  }
  async function connect() {
    const wallet=await waitForWallet();
    if(!wallet||typeof wallet.AddEstablish!=="function")throw Error("Adena browser wallet is required");
    const modern=typeof wallet.GetNetwork==="function";
    if((preferExisting||modern||typeof wallet.SwitchNetwork==="function")&&typeof wallet.GetAccount==="function"){
      try{const existing=await account();if(preferExisting&&!modern)return existing;}
      catch(e){if(e.walletType==="WRONG_NETWORK")await requestSwitch(wallet,e);else if(e.walletType!=="NOT_CONNECTED")throw e;}
    }
    const result=await readWithTimeout(()=>wallet.AddEstablish("Growhaven",GNO_CHAIN_ID),connectTimeout,"Adena did not return a connection decision. Close or resolve the wallet popup, then retry. If it stays blank, try a supported desktop browser.");
    if(result?.type!=="ALREADY_CONNECTED"||result.code!==4001)success(result);
    // Some mobile providers acknowledge permission before GetAccount sees it.
    // Retry only this read, once; never reopen approval or resend a transaction.
    try{return await account();}catch(e){
      if(e.walletType!=="NOT_CONNECTED")throw e;
      await new Promise(resolve=>setTimeout(resolve,postConnectRetryMs));
      return account();
    }
  }
  async function submit(expectedAccount,realm,command,{memo,beforeRequest=()=>{}}={}) {
    const wallet=getWallet();
    if(await account()!==expectedAccount)throw Error("Wallet account changed; reconnect first");
    if(typeof wallet.DoContract!=="function")throw Error("Wallet transaction API unavailable");
    // Adena prompts for user approval. No key, fee override or native transfer.
    // Adena TransactionParams requires messages at the top level, not {tx: ...}.
    const tx=callBuilder(expectedAccount,realm,command);
    if(memo!==undefined){if(!/^GH:[0-9a-f]{32}$/.test(memo))throw Error("Invalid request memo");tx.memo=memo;}
    if(!Array.isArray(tx?.messages)||!tx.messages.length)throw Error("Invalid Adena transaction messages");
    beforeRequest();
    const data=success(await readWithTimeout(()=>wallet.DoContract(tx,false),submitTimeout,"Adena has not returned a transaction hash. Review wallet history before retrying; the transaction may already have been sent."));
    return normalizeHash(data?.hash??data?.txhash??data?.txHash??data?.transactionHash);
  }
  return {connect,account,accountInfo,submit,supportsBeforeRequest:true};
}
