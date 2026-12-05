import {fullRoles,namedGoods} from "./economy-contract.mjs";
const meals=Object.freeze(["breakfast","bread","soup"]);
const crafts=Object.freeze(["tool","fence","parts","furniture"]);
export const recipes=Object.freeze({Chef:meals,Craftsman:crafts});
function number(s,max=Number.MAX_SAFE_INTEGER){
 if(!/^\d+$/.test(s)||!Number.isSafeInteger(Number(s))||Number(s)>max)throw Error("Invalid business integer");
 return Number(s);
}
function fields(text,count){
 const m=/^\("([^"\\]*)" string\)$/.exec(text.trim());
 if(!m)throw Error("Invalid World Full read");
 const p=m[1].split("|");
 if(p[0]!=="v1"||(count!==undefined&&p.length!==count))throw Error("Invalid World Full version or field count");
 return p.slice(1);
}
function numbers(s,count,max=1000000000){
 const p=s.split(",");if(p.length!==count)throw Error("Invalid business fields");return p.map(v=>number(v,max));
}
function bool(s){if(s!=="true"&&s!=="false")throw Error("Invalid business boolean");return s==="true";}
function role(s){if(s!==""&&!fullRoles.includes(s))throw Error("Invalid business role");return s;}
export function parseBusiness(text){
 const [a,b,stock]=fields(text,4),primary=role(a),secondary=role(b);
 const [capacity,used,wood,breakfast,tool,fence]=numbers(stock,6);
 if(capacity<48||capacity>240||used>capacity||(secondary&&(!primary||primary===secondary)))throw Error("Invalid warehouse or business");
 return {primary,secondary,capacity,used,stock:{wood,breakfast,tool,fence}};
}
export function parseExtendedInventory(text){
 const names=["vegetableSeeds","vegetables","bread","soup","parts","furniture","equippedToolUses","placedFences","placedFurniture"];
 return Object.fromEntries(numbers(fields(text,2)[0],names.length).map((v,i)=>[names[i],v]));
}
export function parseFacility(text,roleName){
 if(!fullRoles.includes(roleName))throw Error("Invalid facility");
 const [n,...rows]=fields(text),count=number(n,6);
 if(count<1||rows.length!==count)throw Error("Invalid facility slots");
 return rows.map(row=>{
  const p=row.split(","),ready=number(p[0]);
  if(roleName==="Farmer"){if(p.length!==2)throw Error("Invalid crop slot");return {ready,fertilized:bool(p[1])};}
  if(roleName==="Craftsman"){if(p.length!==2||(ready?!crafts.includes(p[1]):p[1]!==""))throw Error("Invalid craft slot");return {ready,item:p[1]};}
  if(p.length!==1)throw Error("Invalid production slot");return {ready};
 });
}
export function parseLand(text){
 const [n,...rows]=fields(text),count=number(n,12);
 if(count<6||rows.length!==count)throw Error("Invalid land plots");
 return rows.map(row=>{const p=row.split(",");if(p.length!==2)throw Error("Invalid land plot");const ready=number(p[0]),watered=bool(p[1]);if(!ready&&watered)throw Error("Invalid empty plot");return {ready,watered};});
}
export function parseRules(text){
 const [land,warehouse,facility,cooldown]=fields(text,5);
 const [landCost,maxLand]=numbers(land,2),[warehouseCost,baseWarehouse,maxWarehouse]=numbers(warehouse,3),[facilityCost,maxFacility]=numbers(facility,2);
 return {landCost,maxLand,warehouseCost,baseWarehouse,maxWarehouse,facilityCost,maxFacility,cooldown:number(cooldown)};
}
export function parseTerms(text){
 const [cost,slots,fee,next,idle]=fields(text,6);
 return {cost:number(cost),slots:number(slots,6),fee:number(fee),next:number(next),idle:bool(idle)};
}
export function parseIrrigation(text){
 const [a,b]=fields(text,3),water=number(a),capacity=number(b);if(water>capacity||capacity===0)throw Error("Invalid irrigation");return {water,capacity};
}
export function parseMealJobs(text){
 const rows=fields(text,7);
 return rows.map(row=>{const p=row.split(",");if(p.length!==4)throw Error("Invalid meal slot");number(p[0]);bool(p[1]);const ready=number(p[3]);if(ready?!meals.includes(p[2]):p[2]!=="")throw Error("Invalid meal recipe");return {item:p[2],ready};});
}
export function parseCropStock(text){
 const rows=fields(text,7),stock={};
 rows.forEach((row,i)=>{const p=row.split(",");if(p.length!==3||p[0]!==namedGoods[i])throw Error("Invalid named crop inventory");stock[p[0]+"Seed"]=number(p[1],1000000000);stock[p[0]]=number(p[2],1000000000);});
 return stock;
}
export async function readFullBusiness(query,account){
 const [business,extended,land,rules,terms,irrigation,mealJobs,crops,...facilities]=await Promise.all([
  query("BusinessState",account).then(parseBusiness),query("ExtendedInventory",account).then(parseExtendedInventory),
  query("LandState",account).then(parseLand),query("WorldRules").then(parseRules),query("BusinessTerms",account).then(parseTerms),
  query("IrrigationState",account).then(parseIrrigation),query("ExtendedProduction",account).then(parseMealJobs),query("CropInventory",account).then(parseCropStock),
  ...fullRoles.map(r=>query("FacilityState",[account,r]).then(v=>parseFacility(v,r)))
 ]);
 return {...business,stock:{...business.stock,...extended,...crops},land,rules,terms,irrigation,mealJobs,facilities:Object.fromEntries(fullRoles.map((r,i)=>[r,facilities[i]]))};
}
