import {isModernSceneRealm,isStarterSceneRealm} from "./scene-realm.mjs";
import {createRpc,WORLD_V012_REALM,WORLD_V013_REALM} from "./gno-rpc.mjs";
export const professionEquipment=Object.freeze({
 Farmer:Object.freeze({hoe:50,sickle:50,wateringCan:50,sprayer:50,irrigationKit:24}),
 Rancher:Object.freeze({manureShovel:50,milkBucket:50,eggBasket:50,beeSmoker:50,honeyExtractor:100}),
 Chef:Object.freeze({chefKnife:50,cookingPot:50,oven:100,blender:50,coffeeMachine:100}),
 Craftsman:Object.freeze({hammer:50,saw:50,anvil:50})
});
const methods={Farmer:"FarmEquipmentState",Rancher:"RanchEquipmentState",Chef:"ChefEquipmentState",Craftsman:"CraftsmanEquipmentState"};
function integer(s,max){if(!/^\d+$/.test(s)||!Number.isSafeInteger(Number(s))||Number(s)>max)throw Error("Invalid equipment integer");return Number(s);}
export function parseProfessionEquipment(raw,role){
 const spec=professionEquipment[role],m=/^\("([^"\\]*)" string\)$/.exec(raw.trim());
 if(!spec||!m)throw Error("Invalid equipment response");
 const [version,...rows]=m[1].split("|"),ids=new Set(),kinds=new Set();
 if(version!=="v2"||rows.length>Object.keys(spec).length)throw Error("Invalid equipment schema");
 return rows.map(row=>{const [idRaw,kind,usesRaw,maxRaw,listedRaw,...extra]=row.split(",");
  if(extra.length||!Object.hasOwn(spec,kind)||!["true","false"].includes(listedRaw))throw Error("Invalid equipment kind");
  const id=integer(idRaw,1000000000),max=integer(maxRaw,100),uses=integer(usesRaw,max);
  if(!id||max!==spec[kind]||ids.has(id)||kinds.has(kind))throw Error("Invalid equipment ownership");
  ids.add(id);kinds.add(kind);return {id,kind,uses,max,listed:listedRaw==="true"};
 });
}
export function parseProfessionalEquipmentState(raw){
 const m=/^\("([^"\\]*)" string\)$/.exec(String(raw).trim());
 if(!m)throw Error("Invalid equipment state");
 if(m[1]==="unclaimed")return null;
 const [version,...rows]=m[1].split("|"),out=new Map();
 if(version!=="v1"||rows.length>18)throw Error("Invalid equipment state");
 for(const row of rows){const [idRaw,flag,...rest]=row.split(","),id=integer(idRaw,1000000000);if(!id||rest.length||out.has(id)||!["true","false"].includes(flag))throw Error("Invalid equipment flag");out.set(id,flag==="true");}
 return out;
}
export function mergeProfessionalEquipment(items,state){
 if(!state)throw Error("Equipment state unavailable");
 return items.map(t=>{if(!state.has(t.id)||state.get(t.id)&&(t.listed||t.uses===0))throw Error("Inconsistent equipment state");return {...t,equipped:state.get(t.id)};});
}
export async function readProfessionEquipment(rpc,scope,role){
 const items=parseProfessionEquipment(await rpc.queryRealm(scope.realm,methods[role],scope.account),role);
 if(!isModernSceneRealm(scope.realm))return items;
 return mergeProfessionalEquipment(items,parseProfessionalEquipmentState(await rpc.queryRealm(scope.realm,"ProfessionalEquipmentState",scope.account)));
}
export function canReadEquipment(profile,scope,role){
 return isStarterSceneRealm(scope?.realm)&&!!scope.account&&profile?.inventory?.claimed&&Object.hasOwn(methods,role)&&[profile.business?.primary,profile.business?.secondary].includes(role);
}
// Per view, one in-flight read per account/role/profile revision. Results from
// abandoned views cannot repaint another account. No network calls per frame.
export function createProfessionEquipmentReader({rpc=createRpc(),role}){
 let key="",generation=0,items=null;
 function reset(){key="";generation++;items=null;}
 function read(profile,scope,publish){
  if(!canReadEquipment(profile,scope,role)){if(key){reset();publish(null);}return Promise.resolve(null);}
  const next=JSON.stringify([scope.account,scope.realm,profile.height,role]);
  if(next===key)return Promise.resolve(items);
  const previous=key;key=next;const ticket=++generation;
  if(!previous||(JSON.parse(previous)[0]!==scope.account||JSON.parse(previous)[1]!==scope.realm)){items=null;publish(null);}
  return Promise.resolve().then(()=>scope.realm==="stellar"?profile.equipmentItems:readProfessionEquipment(rpc,scope,role)).then(value=>{if(ticket===generation){items=value;publish(value);}return value;},()=>{if(ticket===generation){items=null;publish(null);}return null;});
 }
 return {read,reset};
}
