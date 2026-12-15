import {chefRecipes,craftsmanRecipes,parseProductionStock} from "./production-v012-catalog.mjs";
import {fullRoles,namedGoods} from "./economy-contract.mjs";
import {readSupplementalStock} from "./inventory-v013.mjs";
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
export function parseFacility(text,roleName,v012=false){
 if(!fullRoles.includes(roleName))throw Error("Invalid facility");
 const [n,...rows]=fields(text),count=number(n,6);
 if(count<1||rows.length!==count)throw Error("Invalid facility slots");
 return rows.map(row=>{
  const p=row.split(","),ready=number(p[0]);
  if(roleName==="Farmer"){if(p.length!==2)throw Error("Invalid crop slot");return {ready,fertilized:bool(p[1])};}
  if(roleName==="Craftsman"){if(p.length!==2||(ready?!(v012?Object.hasOwn(craftsmanRecipes,p[1]):crafts.includes(p[1])):p[1]!==""))throw Error("Invalid craft slot");return {ready,item:p[1]};}
  if(p.length!==1)throw Error("Invalid production slot");return {ready};
 });
}
export function parseLand(text,maxLand=12,minLand=6){
 const [n,...rows]=fields(text),count=number(n,maxLand);
 if(count<minLand||rows.length!==count)throw Error("Invalid land plots");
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
export function parseMealJobs(text,v012=false){
 const rows=fields(text,7);
 return rows.map(row=>{const p=row.split(",");if(p.length!==4)throw Error("Invalid meal slot");number(p[0]);bool(p[1]);const ready=number(p[3]);if(ready?!(v012?Object.hasOwn(chefRecipes,p[2]):meals.includes(p[2])):p[2]!=="")throw Error("Invalid meal recipe");return {item:p[2],ready};});
}
export function parseCropStock(text){
 const rows=fields(text,7),stock={};
 rows.forEach((row,i)=>{const p=row.split(",");if(p.length!==3||p[0]!==namedGoods[i])throw Error("Invalid named crop inventory");stock[p[0]+"Seed"]=number(p[1],1000000000);stock[p[0]]=number(p[2],1000000000);});
 return stock;
}
export const unifiedLandKinds=Object.freeze(["wheat","corn","vegetables",...namedGoods,"herbal","coffee","grass","flower","fiber"]);
export function parseLandCrops(text,minLand=6){
 const [count,...rows]=fields(text);const n=number(count,24);
 if(n<minLand||rows.length!==n)throw Error("Invalid unified land count");
 return rows.map(row=>{const p=row.split(",");if(p.length!==4)throw Error("Invalid unified land row");const [item,t,w,f]=p,ready=number(t),watered=bool(w),fertilized=bool(f);if(ready?!unifiedLandKinds.includes(item):item!==""||watered||fertilized)throw Error("Invalid unified land crop");return {item,ready,watered,fertilized};});
}
export function parseFarmerExtra(text){
 const rows=fields(text),keys=["straw","pesticide","cropMedicine","herbal","coffee","grass","flower","fiber"],stock={};
 if(rows.length!==keys.length)throw Error("Invalid extra inventory");
 rows.forEach((row,i)=>{const p=row.split(",");if(p[0]!==keys[i]||p.length!==(i<3?2:3))throw Error("Invalid extra inventory row");if(i<3)stock[p[0]]=number(p[1],1000000000);else{stock[p[0]+"Seed"]=number(p[1],1000000000);stock[p[0]]=number(p[2],1000000000);}});
 return stock;
}
export function parseCropJobs(text){const rows=fields(text);if(rows.length<1||rows.length>6)throw Error("Invalid crop jobs");return rows.map(row=>{const a=row.split(",");if(a.length!==4)throw Error("Invalid crop job");const [item,t,f,w]=a,ready=number(t);if(ready?!["corn","vegetables",...namedGoods].includes(item):item!=="")throw Error("Invalid crop kind");const fertilized=bool(f),watered=bool(w);if(!ready&&(fertilized||watered))throw Error("Invalid empty crop");return {item,ready,fertilized,watered};});}
export function parseProgress(daily,quest,tutorial,achievements,season){const [work,required,reward,claimed]=fields(daily,5),[reset,d,c,day,community,seasonDone]=fields(quest,7),[harvest,sold,finished]=fields(tutorial,4),badges=fields(achievements),[period,item,qty,payout,remaining,end]=fields(season,7);if(!/^[A-Za-z]+$/.test(item)||badges.some(x=>!/^[-a-z]+$/.test(x)))throw Error("Invalid progression labels");return {daily:{work:number(work),required:number(required),reward:number(reward),claimed:bool(claimed)},quest:{reset:number(reset),daily:number(d),community:number(c),dailyDone:bool(day),communityDone:bool(community),seasonDone:bool(seasonDone)},tutorial:{harvest:bool(harvest),sold:bool(sold),finished:bool(finished)},achievements:badges,season:{period:number(period),item,qty:number(qty),reward:number(payout),remaining:number(remaining),end:number(end)}};}
export function parseDecoration(text){const [fence,furniture]=fields(text,3);if(!/^[01]{12}$/.test(fence)||!/^[01]{6}$/.test(furniture))throw Error("Invalid decoration state");return {fence:[...fence].map(x=>x==="1"),furniture:[...furniture].map(x=>x==="1")};}
export function parseCashFlow(raw){const rows=fields(raw,7);const signed=s=>{if(!/^-?\d+$/.test(s)||!Number.isSafeInteger(Number(s)))throw Error("Invalid cash flow");return Number(s);};const result=rows.slice(0,5).map((r,i)=>{const [role,...values]=r.split(",");if(role!==["General",...fullRoles][i]||values.length!==8)throw Error("Invalid cash flow row");const a=values.map(signed);if(a.slice(0,7).some(n=>n<0)||a[0]+a[1]+a[2]-a[3]-a[4]-a[5]-a[6]!==a[7])throw Error("Inconsistent cash flow");return {role,grants:a[0],npcSales:a[1],playerSales:a[2],npcPurchases:a[3],playerPurchases:a[4],investment:a[5],maintenance:a[6],net:a[7]};});const [net,coins,locked]=rows[5].split(",").map(signed);if(!Number.isSafeInteger(net)||!Number.isSafeInteger(coins)||!Number.isSafeInteger(locked)||coins<0||locked<0||result.reduce((n,r)=>n+r.net,0)!==net)throw Error("Invalid cash totals");return {rows:result,net,coins,locked};}
export function parseSupply(raw){const [i,s,c]=fields(raw,4).map(v=>number(v));if(i-s!==c)throw Error("Inconsistent Coin supply");return {issued:i,spent:s,circulating:c};}
export function overviewQueries(raw,query){
 const m=/^\("([^"\\]*)" string\)$/.exec(raw.trim());if(!m)throw Error("Invalid farm overview");const [version,...parts]=m[1].split(";");if(version!=="v1")throw Error("Invalid farm overview version");const map=new Map();for(const part of parts){const i=part.indexOf("=");if(i<1||map.has(part.slice(0,i)))throw Error("Invalid farm overview field");map.set(part.slice(0,i),part.slice(i+1));}
 const keys={NPCQuota:"npc",Inventory:"inventory",Needs:"needs",Happiness:"mood",BusinessState:"business",ExtendedInventory:"extended",LandState:"land",BusinessTerms:"businessTerms",IrrigationState:"irrigation",ExtendedProduction:"jobs",CropInventory:"crops",CropJobs:"cropJobs",DecorationState:"decor",DailyTask:"daily",QuestState:"quest",TutorialState:"tutorial",Achievements:"achievements",BusinessCashFlow:"cashFlow"};
 return async(method,arg)=>{const key=method==="FacilityState"?String(arg[1]).toLowerCase():keys[method];if(!key)return query(method,arg);if(!map.has(key))throw Error("Missing farm overview field: "+key);return '("'+map.get(key)+'" string)';};
}
export async function readFullBusiness(query,account,{overview=null,quick=false,previousRules=null,maxLand=12,v012=false,minLand=6,v013=false}={}){
 // Do not amplify a network outage into many parallel reads. Legacy facade errors may still fall back.
 const raw=overview??await query("FarmOverview",account).catch(error=>{if(error?.code==="RPC_READ_FAILED"||/Gno RPC unavailable/i.test(String(error?.message??error)))throw error;return null;});if(raw!==null)query=overviewQueries(raw,query);
 const extrasTask=v012?Promise.all([query("KitchenInventory",account).then(v=>parseProductionStock(v,"Chef")).catch(()=>null),query("WorkshopInventory",account).then(v=>parseProductionStock(v,"Craftsman")).catch(()=>null),query("LandCropState",account).then(v=>parseLandCrops(v,minLand)).catch(()=>null),query("FarmerExtraInventory",account).then(parseFarmerExtra).catch(()=>null)]):[null,null,null,null];
 const supplementalTask=v013?readSupplementalStock(query,account):null;
 const progressTask=quick?Promise.resolve(null):Promise.all([query("DailyTask",account),query("QuestState",account),query("TutorialState",account),query("Achievements",account),query("SeasonalQuest")]).then(v=>parseProgress(...v)).catch(()=>null);
 const accountingTask=quick?Promise.resolve(null):Promise.all([query("BusinessCashFlow",account).then(parseCashFlow),query("CoinSupply").then(parseSupply)]).then(([flow,supply])=>({flow,supply})).catch(()=>null);
 const [business,extended,land,rules,terms,irrigation,mealJobs,crops,cropJobs,decor,...facilities]=await Promise.all([
  query("BusinessState",account).then(parseBusiness),query("ExtendedInventory",account).then(parseExtendedInventory),
  query("LandState",account).then(v=>parseLand(v,maxLand,minLand)),quick&&previousRules?Promise.resolve(previousRules):query("WorldRules").then(parseRules),query("BusinessTerms",account).then(parseTerms),
  query("IrrigationState",account).then(parseIrrigation),query("ExtendedProduction",account).then(v=>parseMealJobs(v,v012)),query("CropInventory",account).then(parseCropStock),query("CropJobs",account).then(parseCropJobs),query("DecorationState",account).then(parseDecoration),
  ...fullRoles.map(r=>query("FacilityState",[account,r]).then(v=>parseFacility(v,r,v012)))
 ]);
 const [progress,accounting,[kitchenStock,workshopStock,landCrops,farmerExtra],supplemental]=await Promise.all([progressTask,accountingTask,extrasTask,supplementalTask]);
 const verifiedLand=landCrops?.length===land.length&&landCrops.every((p,i)=>p.ready===land[i].ready&&p.watered===land[i].watered)?landCrops:null;
 return {...business,progress,cropJobs,decor,accounting,stock:{...business.stock,...extended,...crops,...kitchenStock?.stock,...workshopStock?.stock,...farmerExtra,...supplemental?.stock},...(v013?{warehouse:supplemental?.warehouse,extraStockComplete:supplemental?.complete}:{}),...(v012?{kitchenStock,workshopStock,landCrops:verifiedLand}:{}),land:verifiedLand??land,rules,terms,irrigation,mealJobs,facilities:Object.fromEntries(fullRoles.map((r,i)=>[r,facilities[i]]))};
}
