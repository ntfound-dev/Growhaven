import {createGnoAdapter,DEPLOYED_REALM} from "./gno.mjs";
import {validAddress,GNO_CHAIN_ID} from "./gno-rpc.mjs";
import {createFarmSession} from "./farm-session.mjs";
const key="growhaven-onyx-entry-v1";
import {createWorldSceneSession} from "./world-wallet.mjs";
let active=null;
// A public routing hint only. Never trust it as proof of authentication or balances.
export function rememberEntry(storage,scope){
 if(scope.chainId!==GNO_CHAIN_ID||scope.realm!==DEPLOYED_REALM||!validAddress(scope.account))throw Error("Invalid wallet session");
 storage.setItem(key,JSON.stringify({chainId:scope.chainId,realm:scope.realm,account:scope.account}));
}
export function clearEntry(storage){try{storage.removeItem(key)}catch{}}
export function readEntry(storage){
 try{const s=JSON.parse(storage.getItem(key));return s?.chainId===GNO_CHAIN_ID&&s.realm===DEPLOYED_REALM&&validAddress(s.account)?s:null}catch{return null}
}
export async function openEntry(storage,adapter=createGnoAdapter()){
 const hint=readEntry(storage);
 if(!hint)throw Error("Connect Adena from the main menu first.");
 const session=createFarmSession(adapter);
 await session.resume(hint.account);
 active=session;
 return session;
}
export async function openWorldEntry(session=createWorldSceneSession()){
 await session.resume();active=session;return session;
}
export function entrySession(){return active}
