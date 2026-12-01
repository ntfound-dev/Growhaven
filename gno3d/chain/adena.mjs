import {GNO_CHAIN_ID,validAddress,validRealm,normalizeHash} from "./gno-rpc.mjs";
import {farmCommand} from "./contract.mjs";
const functions=Object.freeze({claim:"Claim",plant:"Plant",water:"Water",harvest:"Harvest",buySeed:"BuySeed",sellWheat:"SellWheat"});
function success(result) {
  if(result?.status!=="success"||result.code!==0)throw Error("Adena request was not approved or failed");
  return result.data;
}
export function makeCall(account,realm,command) {
  if(!validAddress(account)||!validRealm(realm))throw Error("Invalid Gno account or realm");
  const c=farmCommand(command.action,command.plot);
  return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:functions[c.action],args:c.plot===undefined?[]:[String(c.plot)]}}]};
}
export function createAdena(injected) {
  const getWallet=()=>injected??globalThis.adena;
  async function accountInfo() {
    const wallet=getWallet();
    if(!wallet||typeof wallet.GetAccount!=="function")throw Error("Adena browser wallet is required");
    const data=success(await wallet.GetAccount());
    if(data?.chainId!==GNO_CHAIN_ID)throw Error("Switch Adena to Onyx testnet (onyx-1)");
    if(!validAddress(data.address))throw Error("Invalid wallet account");
    return {address:data.address,chainId:data.chainId,coins:typeof data.coins==="string"?data.coins:null};
  }
  async function account() {
    return (await accountInfo()).address;
  }
  async function connect() {
    const wallet=getWallet();
    if(!wallet||typeof wallet.AddEstablish!=="function")throw Error("Adena browser wallet is required");
    success(await wallet.AddEstablish("Growhaven"));
    return account();
  }
  async function submit(expectedAccount,realm,command) {
    const wallet=getWallet();
    if(await account()!==expectedAccount)throw Error("Wallet account changed; reconnect first");
    if(typeof wallet.DoContract!=="function")throw Error("Wallet transaction API unavailable");
    // Adena prompts for user approval. No key, fee override or native transfer.
    const data=success(await wallet.DoContract({tx:makeCall(expectedAccount,realm,command)}));
    return normalizeHash(data?.hash);
  }
  return {connect,account,accountInfo,submit};
}
