import {validateAdapter} from "./contract.mjs";
// P0: explicit unavailable adapter. P1 supplies a real verified wallet/RPC
// transport. Never silently fall back to local writes in network mode.
export function createGnoAdapter() {
  const unavailable=async()=>{throw Error("Gno testnet is not connected");};
  return Object.freeze(validateAdapter({
    id:"gno",mode:"network",available:false,
    connect:unavailable,readFarm:unavailable,
    submit:unavailable,getTransaction:unavailable
  }));
}
