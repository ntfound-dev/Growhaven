import {validateAdapter,chainScope,scopeKey,networkReceipt} from "./contract.mjs";
import {GNO_CHAIN_ID,validRealm,createRpc} from "./gno-rpc.mjs";
import {createAdena} from "./adena.mjs";
// Set only after the official Growhaven realm has been deployed and reviewed.
// Never accept a realm from a URL parameter, local save, or wallet response.
export const DEPLOYED_REALM = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/valley";
export function createGnoAdapter({realm=DEPLOYED_REALM,rpc=createRpc(),wallet=createAdena()}={}) {
  const enabled=validRealm(realm);
  const unavailable=()=>{throw Error("Gno testnet is not connected");};
  let scope=null;
  let busy=false;
  const pending=new Map();
  function requireScope(expected) {
    if(!enabled||!scope)unavailable();
    if(!expected||scopeKey(expected)!==scopeKey(scope))throw Error("Chain scope changed; reconnect first");
    return scope;
  }
  return Object.freeze(validateAdapter({
    id:"gno",mode:"network",available:enabled,
    async connect() {
      if(!enabled)unavailable();
      if(busy)throw Error("A wallet request is in progress");
      scope=null;
      const account=await wallet.connect();
      await rpc.status();
      scope=chainScope(GNO_CHAIN_ID,realm,account);
      return scope;
    },
    async resume(expectedAccount) {
      if(!enabled)unavailable();
      if(busy)throw Error("A wallet request is in progress");
      scope=null;
      const account=await wallet.account();
      if(account!==expectedAccount)throw Error("Wallet changed. Sign in again.");
      await rpc.status();
      scope=chainScope(GNO_CHAIN_ID,realm,account);
      return scope;
    },
    async readFarm(expected) {
      const current=requireScope(expected);
      return rpc.readFarm(realm,current.account);
    },
    async submit(expected,command) {
      const current=requireScope(expected);
      if(busy)throw Error("A wallet request is in progress");
      busy=true;
      try {
        await rpc.status();
        const hash=await wallet.submit(current.account,realm,command);
        pending.set(hash,current);
        return networkReceipt(current,hash,"pending");
      } finally {busy=false;}
    },
    async getTransaction(expected,hash) {
      const current=requireScope(expected);
      if(!pending.has(hash)||scopeKey(pending.get(hash))!==scopeKey(current))throw Error("Unknown transaction for this session");
      const result=await rpc.transaction(hash);
      return networkReceipt(current,result.hash,result.status,result.height);
    }
  }));
}
