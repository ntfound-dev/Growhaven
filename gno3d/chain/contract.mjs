// Transport-independent boundary. Never use a browser save as chain evidence.
export const FARM_ACTIONS = Object.freeze(["claim","plant","water","harvest","buySeed","sellWheat"]);
export const TX_STATES = Object.freeze(["pending","confirmed","failed"]);
export function chainScope(chainId, realm, account) {
  for (const value of [chainId,realm,account]) {
    if (typeof value !== "string" || !value.trim() || value !== value.trim()) throw Error("Invalid chain scope");
  }
  return Object.freeze({chainId,realm,account});
}
export function scopeKey(scope) {
  const {chainId,realm,account}=chainScope(scope.chainId,scope.realm,scope.account);
  return JSON.stringify([chainId,realm,account]);
}
export function farmCommand(action, plot) {
  if (!FARM_ACTIONS.includes(action)) throw Error("Unsupported farm action");
  if (["plant","water","harvest"].includes(action)) {
    // Initial Gno realm supports six wheat plots, not all local fields.
    if (!Number.isSafeInteger(plot) || plot<0 || plot>=6) throw Error("Invalid realm plot");
    return Object.freeze({action,plot});
  }
  if (plot!==undefined) throw Error("Unexpected plot");
  return Object.freeze({action});
}
export function validateAdapter(adapter) {
  if (!adapter || typeof adapter.id!=="string" || !adapter.id || !["simulation","network"].includes(adapter.mode)) throw Error("Invalid adapter");
  for (const method of ["connect","readFarm","submit","getTransaction"]) {
    if (typeof adapter[method]!=="function") throw Error("Missing adapter method: "+method);
  }
  return adapter;
}
// A pending hash is not a successful transaction. Only a transport that checks
// committed execution may construct a confirmed receipt.
export function networkReceipt(scope, hash, status, height) {
  const verifiedScope=chainScope(scope.chainId,scope.realm,scope.account);
  if (typeof hash!=="string" || !hash.trim() || !TX_STATES.includes(status)) throw Error("Invalid receipt");
  if (status==="confirmed" && (!Number.isSafeInteger(height)||height<1)) throw Error("Missing committed height");
  return Object.freeze({scope:verifiedScope,hash,status,...(height===undefined?{}:{height})});
}
