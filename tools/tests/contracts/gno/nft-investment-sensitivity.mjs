// Incremental investment sensitivity; not live ROI, cash flow forecast or a change to SC.
// All price/care/time assumptions documented in economy.md section 14.52.
import {writeFileSync} from "node:fs";
function run(){
 // Equal 72-Coin available investment capital. Buy one additional unit of
 // capacity per role, retain unspent balance. Ranch expansion includes hen.
 const capital=72;
 const roles=[
 {role:"Farmer",cost:60,baseSeconds:45,output:2,input:4,prices:[12,13,14],trait:"seconds",baseline:88},
 {role:"Rancher",cost:72,baseSeconds:120,output:2,input:8,prices:[26,28,30],trait:"energy",baseline:96},
 {role:"Chef",cost:50,baseSeconds:45,output:1,input:13,prices:[21,24,29],trait:"seconds",baseline:90},
 {role:"Craftsman",cost:50,baseSeconds:30,output:1,input:2,prices:[10,11,12],trait:"seconds",baseline:84}
 ];
 const cases=[];
 for(const role of roles)for(const grade of [0,1,2,3])for(const seconds of [180,300,600,3600])for(const demand of [0,1,2,4,8,20])for(const price of role.prices)for(const care of [1,3,5]){
  // Recipe-only window: intentionally ignores travel, latency, recovery and
  // individual inventory constraints. Ranch interval uses a 120s lower bound.
  const duration=role.trait==="seconds"?Math.max(10,role.baseSeconds-grade):role.baseSeconds;
  const cycles=Math.min(demand,Math.floor(seconds/duration));
  const noGrade=Math.min(demand,Math.floor(seconds/role.baseSeconds));
  const margin=price-role.input-care;
  // No production forced at negative contribution, and no hypothetical
  // NPC outlet: demand is paid incremental player orders only.
  const sold=margin>0?cycles:0,baseSold=margin>0?noGrade:0;
  const contribution=sold*margin;
  const gradeContribution=(sold-baseSold)*margin;
  const energy=role.trait==="energy"?grade*sold:0;
  if(sold<0||sold>demand||gradeContribution<0||capital-role.cost<0)throw Error("investment bounds");
  if(demand===0&&(contribution!==0||gradeContribution!==0))throw Error("unfunded demand");
  cases.push({role:role.role,capital,cost:role.cost,unspent:capital-role.cost,grade,seconds,demand,price,care,margin,sold,contribution,gradeContribution,energy,netFirstWindow:contribution-role.cost,breakEvenWindows:contribution>0?Math.ceil(role.cost/contribution):null,breakEvenBatches:margin>0?Math.ceil(role.cost/margin):null,returnOnAllocatedCapital:contribution/capital});
 }
 // Distinguish the common investment budget from price paid, and compare
 // using same demand, elapsed window and care assumptions; no price fitting.
 const common=cases.filter(x=>x.grade===2&&x.seconds===300&&x.demand===2&&x.care===3&&x.price===({Farmer:13,Rancher:28,Chef:24,Craftsman:12}[x.role]));
 const parity=(Math.max(...common.map(x=>x.contribution))-Math.min(...common.map(x=>x.contribution)))/Math.max(...common.map(x=>x.contribution));
 const traitOnly=cases.filter(x=>x.grade===3&&x.seconds===600&&x.demand===20&&x.care===3&&x.price===({Farmer:13,Rancher:28,Chef:24,Craftsman:12}[x.role]));
 return {cases,common,parity,traitOnly};
}
const result=run();
if(process.argv.length!==3)throw Error("Usage: node nft-investment-sensitivity.mjs REPORT.json");
writeFileSync(process.argv[2],JSON.stringify(result,null,2)+"\n");
console.log("PASS investment sensitivity",result.cases.length,"cases");
