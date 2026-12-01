import {GNO_CHAIN_ID,validAddress} from "./gno-rpc.mjs";

export function deploymentPath(address) {
  if(!validAddress(address)) throw Error("Invalid public Gno address");
  return "gno.land/r/"+address+"/valley";
}

// Readiness is not proof of a deployment. No write or signature is requested.
export async function inspectNetwork(rpc) {
  const status=await rpc.status();
  if(status.chainId!==GNO_CHAIN_ID||!Number.isSafeInteger(status.height)||status.height<1)
    throw Error("Unexpected Onyx network status");
  return {chainId:status.chainId,height:status.height};
}

export async function inspectWallet(wallet) {
  const address=await wallet.connect();
  const info=await wallet.accountInfo();
  if(info.address!==address||info.chainId!==GNO_CHAIN_ID)throw Error("Wallet changed; reconnect first");
  return {address,chainId:info.chainId,coins:info.coins,realm:deploymentPath(address)};
}
