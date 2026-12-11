import {isModernSceneRealm} from "./scene-realm.mjs";
import {createRpc,WORLD_V013_REALM,validAddress} from "./gno-rpc.mjs";
const fail=()=>{throw Error("Invalid ranch production state");};
const integer=(v,max=1000000000)=>{if(!/^(0|[1-9]\d*)$/.test(String(v))||!Number.isSafeInteger(Number(v))||Number(v)>max)fail();return Number(v);};
const rows=raw=>{const m=/^\("([^"\\]*)" string\)$/.exec(String(raw).trim());if(!m)fail();const [version,...p]=m[1].split("|");if(version!=="v1")fail();return p;};
export const ranchFeedRecipes=Object.freeze({
 hay:Object.freeze({inputs:Object.freeze({grass:2}),seconds:60,output:2}),
 poultryFeed:Object.freeze({inputs:Object.freeze({corn:1,wheat:1}),seconds:90,output:2}),
 cattleFeed:Object.freeze({inputs:Object.freeze({hay:2,corn:1}),seconds:120,output:2})
});
export const livestockFeeds=Object.freeze({hen:Object.freeze({corn:1,wheat:2,poultryFeed:1}),cow:Object.freeze({corn:2,grass:2,straw:3,hay:2,cattleFeed:1})});
export function parseRanchFeed(raw){
 const p=rows(raw);if(p.length!==4)fail();const [kind,a,t,...extra]=p[0].split(","),amount=integer(a,6),ready=integer(t,Number.MAX_SAFE_INTEGER);
 if(extra.length||(ready?(!Object.hasOwn(ranchFeedRecipes,kind)||amount<2||amount%2!==0):(kind!==""||amount!==0)))fail();
 const stock={};Object.keys(ranchFeedRecipes).forEach((key,i)=>{const [k,v,...rest]=p[i+1].split(",");if(k!==key||rest.length)fail();stock[key]=integer(v);});return {kind,amount,ready,stock};
}
export function parseCompost(raw){
 const p=rows(raw);if(p.length!==7)fail();const [pendingHen,pendingCow,hen,cow,ready,amount,fertilizer]=p.map((v,i)=>integer(v,i<2?24:i===4?Number.MAX_SAFE_INTEGER:i===5?6:1000000000));
 if((ready===0)!==(amount===0))fail();return {pendingHen,pendingCow,hen,cow,ready,amount,fertilizer};
}
export async function readRanchProduction(scope,rpc=createRpc()){
 if(!isModernSceneRealm(scope?.realm)||!validAddress(scope.account))fail();
 const [feed,compost]=await Promise.all([rpc.queryRealm(scope.realm,"RanchFeedState",scope.account).then(parseRanchFeed),rpc.queryRealm(scope.realm,"CompostState",scope.account).then(parseCompost)]);
 return {feed,compost};
}
export function ranchFeedLimit(kind,stock){const recipe=ranchFeedRecipes[kind];return recipe?Math.min(3,...Object.entries(recipe.inputs).map(([k,n])=>Math.floor(Math.max(0,Number(stock?.[k])||0)/n))):0;}
