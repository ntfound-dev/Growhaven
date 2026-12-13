// Exact daily reward budget model, not a production or market simulation.
import {writeFileSync} from "node:fs";
function assert(ok,message){if(!ok)throw Error(message)}
function dayBudget(available,groups,limit=3000000,base=100){
 let normal=0,bonus=0,recycled=0;
 const out=[];
 for(const {count,stake} of groups){
  let claims=0,extras=0;
  const baseLeft=()=>Math.max(0,base-normal);
  const fits=(n,b)=>3*n+b<=limit-normal-bonus&&Math.max(0,3*n-baseLeft())+b<=available-recycled;
  const maxFit=(count,extra)=>{
   let lo=0,hi=count;
   while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(fits(mid,extra*mid))lo=mid;else hi=mid-1}
   return lo;
  };
  const pay=(n,b)=>{recycled+=Math.max(0,3*n-baseLeft())+b;normal+=3*n;bonus+=b;claims+=n;extras+=b};
  if(stake){const n=maxFit(count,1);pay(n,n)}
  pay(maxFit(count-claims,0),0);
  out.push({stake,count,claims,extras});
 }
 assert(recycled<=available&&normal+bonus<=limit&&recycled===Math.max(0,normal-base)+bonus,"budget invariant");
 return {normal,bonus,recycled,out};
}
function brute(available,groups,limit=3000000,base=100){
 let normal=0,bonus=0,recycled=0;const out=[];
 for(const {count,stake} of groups){let claims=0,extras=0;for(let i=0;i<count;i++){
   const cost=Math.max(0,3-Math.max(0,base-normal));
   if(normal+bonus+3>limit||recycled+cost>available)continue;
   normal+=3;recycled+=cost;claims++;
   if(stake&&normal+bonus+1<=limit&&recycled+1<=available){bonus++;recycled++;extras++}
 }out.push({stake,count,claims,extras})}
 return {normal,bonus,recycled,out}
}
function run(){
 let checked=0;
 for(let a=0;a<=24;a++)for(let n=0;n<=12;n++)for(const stakeFirst of [true,false])for(const limit of [7,25,100])for(const base of [0,5,100]){
 const groups=[{count:n,stake:true},{count:12-n,stake:false}];if(!stakeFirst)groups.reverse();
 assert(JSON.stringify(dayBudget(a,groups,limit,base))===JSON.stringify(brute(a,groups,limit,base)),"grouped vs wallet-by-wallet");checked++}
 const cases=[];
 for(const [population,days] of [[100,30],[1000,90],[10000,180],[100000,365]])for(const eligibleSpend of [0,4,12,20])for(const stakeShare of [0,50,100])for(const stakeFirst of [true,false]){
 const groups=[{count:Math.floor(population*stakeShare/100),stake:true},{count:population-Math.floor(population*stakeShare/100),stake:false}];if(!stakeFirst)groups.reverse();
 let spending=0,recycled=0,normal=0,bonus=0,stakerClaims=0,freeClaims=0;
 for(let day=0;day<days;day++){
 spending+=population*eligibleSpend;
 const d=dayBudget(Math.floor(spending/4)-recycled,groups);
 recycled+=d.recycled;normal+=d.normal;bonus+=d.bonus;
 for(const g of d.out)if(g.stake)stakerClaims+=g.claims;else freeClaims+=g.claims;
 assert(recycled<=Math.floor(spending/4),"cumulative recycling");
 }
 cases.push({population,days,eligibleSpend,stakeShare,stakeFirst,normal,bonus,recycled,spending,stakerClaims,freeClaims,missed:population*days-stakerClaims-freeClaims});
 }
 return {checked,cases};
}
function splitDay(normalAvailable,stakeAvailable,groups){
 let normal=0,bonus=0,normalUsed=0;const out=[];
 for(const {count,stake} of groups){
  const claims=Math.min(count,Math.floor((2900000-normal)/3),Math.floor((Math.max(0,100-normal)+normalAvailable-normalUsed)/3));
  const extra=stake?Math.min(claims,100000-bonus,stakeAvailable-bonus):0;
  normalUsed+=Math.max(0,3*claims-Math.max(0,100-normal));normal+=3*claims;bonus+=extra;
  out.push({stake,count,claims,extras:extra});
 }
 if(normalUsed>normalAvailable||bonus>stakeAvailable||normal+bonus>3000000)throw Error("split budget invariant");
 return {normal,bonus,normalUsed,out};
}
function splitRun(){
 const cases=[];
 for(const [population,days] of [[100,30],[1000,90],[10000,180],[100000,365]])for(const eligibleSpend of [0,4,12,20])for(const stakeShare of [0,50,100])for(const stakeFirst of [true,false]){
 const groups=[{count:Math.floor(population*stakeShare/100),stake:true},{count:population-Math.floor(population*stakeShare/100),stake:false}];if(!stakeFirst)groups.reverse();
 let spending=0,normalUsed=0,bonus=0,stakerClaims=0,freeClaims=0;
 for(let day=0;day<days;day++){
  spending+=population*eligibleSpend;
  const available=Math.floor(spending*24/100)-normalUsed;
  const d=splitDay(available,Math.floor(spending/100)-bonus,groups);
  const noBonus=splitDay(available,0,groups);
  if(d.out.some((g,i)=>g.claims!==noBonus.out[i].claims))throw Error("bonus reduced normal claims");
  normalUsed+=d.normalUsed;bonus+=d.bonus;
  if(normalUsed+bonus>Math.floor(spending/4))throw Error("combined recycling");
  for(const g of d.out)if(g.stake)stakerClaims+=g.claims;else freeClaims+=g.claims;
 }
 cases.push({population,days,eligibleSpend,stakeShare,stakeFirst,normalUsed,bonus,stakerClaims,freeClaims,missed:population*days-stakerClaims-freeClaims});
 }
 return cases;
}
const result=run();
result.splitCases=splitRun();
if(process.argv.length!==3)throw Error("Usage: node quest-budget-stress.mjs REPORT.json");
writeFileSync(process.argv[2],JSON.stringify(result,null,2)+"\n");
console.log("PASS quest budget:",result.checked,"wallet-by-wallet cross-checks,",result.cases.length,"historical shared-budget cases,",result.splitCases.length,"split-budget cases");
