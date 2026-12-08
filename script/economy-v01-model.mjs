// Illustrative, deterministic profit sensitivity fixture; NOT a price oracle,
// executable exchange rate, measured gameplay benchmark or earnings forecast.
import {pathToFileURL} from "node:url";

export const scenarioPrices=Object.freeze({corn:6000,wheat:4000,eggs:4000,henManure:1000,bread:11500,wood:2000,parts:7500});
const fixtures=Object.freeze([
 {role:"Farmer",outputs:{corn:36},inputs:{},coinInputs:84,otherCost:18000},
 {role:"Rancher",outputs:{eggs:30,henManure:15},inputs:{corn:15},coinInputs:0,otherCost:15000},
 {role:"Chef",outputs:{bread:12},inputs:{wheat:24},coinInputs:0,otherCost:12000},
 {role:"Craftsman",outputs:{parts:12},inputs:{wood:24},coinInputs:0,otherCost:12000}
]);
const scaled=(n,bps)=>Math.floor(n*bps/10000);
const sum=(items,prices)=>Object.entries(items).reduce((s,[item,qty])=>s+qty*prices[item],0);
function bounded(n,min,max,label){
 if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError("Invalid "+label);
 return n;
}
export function modelProfit({sellThroughBps=10000,inputCostBps=10000,coinShadow=2000}={}){
 bounded(sellThroughBps,0,10000,"sell-through");
 bounded(inputCostBps,0,30000,"input cost factor");
 bounded(coinShadow,0,1000000,"Coin shadow value");
 return fixtures.map(({role,outputs,inputs,coinInputs,otherCost})=>{
  const gross=scaled(sum(outputs,scenarioPrices),sellThroughBps);
  const growInputs=scaled(sum(inputs,scenarioPrices),inputCostBps);
  const coinCost=coinInputs*coinShadow;
  return {role,gross,growInputs,coinInputs,coinCost,otherCost,profit:gross-growInputs-coinCost-otherCost};
 });
}
// One session per role, no invented counterparties. Quantities are physical
// stock flows, independent of hypothetical prices. Positive balances require
// additional consumers/storage; negative balances require additional suppliers
// or opening stock. This is not a closed-market simulation.
export function materialBalance(){
 const balances=new Map();
 for(const {outputs,inputs} of fixtures){
  for(const [item,n] of Object.entries(outputs))balances.set(item,(balances.get(item)??0)+n);
  for(const [item,n] of Object.entries(inputs))balances.set(item,(balances.get(item)??0)-n);
 }
 return Object.fromEntries([...balances].sort(([a],[b])=>a.localeCompare(b)));
}
export function parity(rows,toleranceBps=1000){
 bounded(toleranceBps,0,10000,"parity tolerance");
 if(!Array.isArray(rows)||rows.length!==4||new Set(rows.map(r=>r.role)).size!==4||rows.some(r=>!Number.isSafeInteger(r.profit)))throw new TypeError("Four role profits required");
 const sorted=rows.map(r=>r.profit).sort((a,b)=>a-b),median=(sorted[1]+sorted[2])/2;
 return {median,withinTarget:median>0&&rows.every(r=>Math.abs(r.profit-median)*10000<=median*toleranceBps)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 console.log("Physical material balance (one illustrative session per role):",materialBalance());
 for(const [label,settings] of [["calibrated baseline",{}],["80% sold",{sellThroughBps:8000}],["GROW inputs +20%",{inputCostBps:12000}],["Coin shadow +50%",{coinShadow:3000}]]){
  const rows=modelProfit(settings);console.log(label,"(micro-GROW, scenario only)");console.table(rows);console.log(parity(rows));
 }
}
