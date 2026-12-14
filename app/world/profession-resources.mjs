// Read-only HUD projection: all professions share the same account balance and bag.
import {marketArt} from "../market/market-art.mjs?v=resource25";
import {namedGoods} from "../chain/economy-contract.mjs";
import {chefRecipes,craftsmanRecipes} from "../chain/production-v012-catalog.mjs";

const valid=n=>Number.isSafeInteger(n)&&n>=0;
const metric=(label,art,value)=>({label,art,value:valid(value)?String(value):"—"});
export function professionResources(role,claimed,inventory={},stock={}){
 const items={...inventory,...stock};
 const sum=keys=>{const values=keys.map(k=>items[k]).filter(valid);return claimed&&values.length?values.reduce((a,b)=>a+b,0):undefined;};
 const read=key=>claimed?items[key]:undefined;
 const coin=metric("Coin","coins",read("coins"));
 switch(role?.toLowerCase()){
  case "rancher":return [coin,metric("Eggs","eggs",read("eggs")),metric("Milk","milk",read("milk"))];
  case "chef":return [coin,metric("Ingredients","wheat",sum([...new Set([...Object.values(chefRecipes).flatMap(r=>Object.keys(r.inputs)).filter(k=>!Object.hasOwn(chefRecipes,k)),...namedGoods])])),metric("Meals","bread",sum(Object.keys(chefRecipes).filter(k=>chefRecipes[k].station!=="drink")))];
  case "craftsman":return [coin,metric("Wood","wood",read("wood")),metric("Goods","tool",sum(Object.keys(craftsmanRecipes).filter(k=>!craftsmanRecipes[k].nft)))];
  default:return [];
 }
}
export function farmResources(workspace,shown,bag){
 if(workspace==="rancher")return professionResources("rancher",!!shown?.claimed,bag?.items??shown??{});
 return [metric("Coin","coins",shown?.claimed?shown.coins:undefined),metric("Seeds","seed",shown?.claimed?(bag?.seeds??shown.seeds):undefined),metric("Crops","wheat",shown?.claimed?(bag?.crops??shown.wheat):undefined)];
}
export function estateHudResources(profile,estateRole){
 const inv=profile?.inventory??{},claimed=!!inv.claimed,role=claimed?inv.role:null;
 if(role==="Farmer")return farmResources("starter",inv);
 if(["Rancher","Chef","Craftsman"].includes(role))return professionResources(role,true,inv,role===estateRole?profile?.business?.stock:{});
 return professionResources(estateRole,false);
}
// Scope the HUD to the connected identity; never infer a connected player's
// profession from the estate or display old balances as current balances.
export function estateHudState(state,estateRole){
 const account=state.scope?.account??state.appearanceScope?.account;
 const own=profile=>account&&profile?.account===account?profile:null;
 const live=own(state.data),pending=state.pending?own(state.displayData):null;
 const current=pending??live,cached=own(state.lastKnownProfile);
 const profile=current??cached;
 const role=profile?.inventory?.claimed?profile.inventory.role:null;
 const known=["Farmer","Rancher","Chef","Craftsman"].includes(role);
 const metrics=known?estateHudResources(profile,estateRole):account?[metric("Coin","coins"),metric("Items","seed"),metric("Products","tool")]:estateHudResources(null,estateRole);
 return {role:known?role:null,stale:!current&&!!cached,metrics:current&&known?metrics:metrics.map(row=>({...row,value:"—"}))};
}
export function renderResourceMetrics(cells,metrics){
 metrics.forEach(({label,art,value},i)=>{
  const cell=cells[i];if(!cell)return;
  const name=cell.querySelector("small"),count=cell.querySelector("b"),icon=cell.querySelector("img");
  if(name&&name.textContent!==label)name.textContent=label;
  if(count&&count.textContent!==value)count.textContent=value;
  if(icon&&icon.dataset.hudArt!==art){icon.src=marketArt(art);icon.dataset.hudArt=art;}
 });
}
