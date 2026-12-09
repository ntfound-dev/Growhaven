// Read-only HUD projection: all professions share the same account balance and bag.
import {marketArt} from "./market-art.mjs?v=resource25";
import {namedGoods} from "../chain/economy-contract.mjs";

const valid=n=>Number.isSafeInteger(n)&&n>=0;
const metric=(label,art,value)=>({label,art,value:valid(value)?String(value):"—"});
export function professionResources(role,claimed,inventory={},stock={}){
 const items={...inventory,...stock};
 const sum=keys=>{const values=keys.map(k=>items[k]).filter(valid);return claimed&&values.length?values.reduce((a,b)=>a+b,0):undefined;};
 const read=key=>claimed?items[key]:undefined;
 const coin=metric("Coin","coins",read("coins"));
 switch(role?.toLowerCase()){
  case "rancher":return [coin,metric("Eggs","eggs",read("eggs")),metric("Milk","milk",read("milk"))];
  case "chef":return [coin,metric("Ingredients","wheat",sum(["wheat","corn","eggs","milk","vegetables",...namedGoods])),metric("Meals","bread",sum(["breakfast","bread","soup"]))];
  case "craftsman":return [coin,metric("Wood","wood",read("wood")),metric("Goods","tool",sum(["tool","parts","fence","furniture"]))];
  default:return [];
 }
}
export function farmResources(workspace,shown,bag){
 if(workspace==="rancher")return professionResources("rancher",!!shown?.claimed,bag?.items??shown??{});
 return [metric("Coin","coins",shown?.claimed?shown.coins:undefined),metric("Seeds","seed",shown?.claimed?(bag?.seeds??shown.seeds):undefined),metric("Crops","wheat",shown?.claimed?(bag?.crops??shown.wheat):undefined)];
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
