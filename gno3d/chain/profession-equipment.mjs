import {createRpc,WORLD_V012_REALM} from "./gno-rpc.mjs";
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
export function canReadEquipment(profile,scope,role){
 return scope?.realm===WORLD_V012_REALM&&!!scope.account&&profile?.inventory?.claimed&&Object.hasOwn(methods,role)&&[profile.business?.primary,profile.business?.secondary].includes(role);
}
// Per view, one in-flight read per account/role/profile revision. Results from
// abandoned views cannot repaint another account. No network calls per frame.
export function createProfessionEquipmentReader({rpc=createRpc(),role}){
 let key="",generation=0,items=null;
 function reset(){key="";generation++;items=null;}
 function read(profile,scope,publish){
  if(!canReadEquipment(profile,scope,role)){if(key){reset();publish(null);}return Promise.resolve(null);}
  const next=JSON.stringify([scope.account,profile.height,role]);
  if(next===key)return Promise.resolve(items);
  const previous=key;key=next;const ticket=++generation;
  if(!previous||JSON.parse(previous)[0]!==scope.account){items=null;publish(null);}
  return Promise.resolve().then(()=>rpc.queryRealm(scope.realm,methods[role],scope.account)).then(raw=>parseProfessionEquipment(raw,role)).then(value=>{if(ticket===generation){items=value;publish(value);}return value;},()=>{if(ticket===generation){items=null;publish(null);}return null;});
 }
 return {read,reset};
}
