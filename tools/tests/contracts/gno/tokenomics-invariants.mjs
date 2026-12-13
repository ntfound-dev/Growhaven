// Aggregate invariant model of current candidate limits, not VM/load proof.
// Integer base units throughout. No invented production, income or exchange price.
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";

const U=1000000n,POOL=40000000n*U,MAX=100000000n*U;
const allocations=[40000000n,10000000n,10000000n,10000000n,5000000n,10000000n,5000000n,5000000n,5000000n].map(x=>x*U);
const sum=xs=>xs.reduce((a,b)=>a+b,0n);
const min=(...xs)=>xs.reduce((a,b)=>a<b?a:b);
const max=(a,b)=>a>b?a:b;
const populations=[1000,10000,100000,1000000].map(BigInt);
const weights=[[25n,25n,25n,25n],[60n,20n,10n,10n],[40n,30n,5n,25n]];
const roles=["Farmer","Rancher","Chef","Craftsman"];
const serial=(_k,v)=>typeof v==="bigint"?v.toString():v;
assert.equal(sum(allocations),MAX);

function rewardModel(n,participation,capBps,claimBps,walletCap){
 const participants=n*participation/100n;
 let hardTotal=0n,committed=0n,assigned=0n,paid=0n;
 for(let season=1n;season<=60n;season++){
  const hard=POOL*season/60n-POOL*(season-1n)/60n;
  const cap=hard*capBps/10000n;
  const wallet=min(walletCap,cap);
  // Conversion is currently disabled: no reserved or paid conversion.
  const a=min(cap,participants*wallet);
  const p=a*claimBps/10000n;
  hardTotal+=hard;committed+=cap;assigned+=a;paid+=p;
  assert(p<=a&&a<=cap&&cap<=hard&&wallet<=500n*U);
  assert(paid<=assigned&&assigned<=committed&&committed<=POOL);
  assert(MAX-paid>=MAX-POOL);
 }
 assert.equal(hardTotal,POOL);
 return {population:n,participants,participation,capBps,claimBps,walletCap,hardTotal,committed,assigned,paid,outstanding:assigned-paid,unassigned:POOL-assigned};
}
function overlap(a,b,c,d){return max(0n,min(b,d)-max(a,c));}
function allocation(day,n,budget){
 const b=min(budget,3n*n);
 return {budget:b,each:b/n,remainder:b%n,rotation:day%n};
}
function cohort(a,n,lo,hi){
 const end=a.rotation+a.remainder;
 return a.each*(hi-lo)+overlap(lo,hi,a.rotation,min(n,end))+overlap(lo,hi,0n,max(0n,end-n));
}
function dailyModel(n,split,spend,stakeShare,claimShare,stakeReverse){
 const counts=split.map(p=>n*p/100n);
 assert.equal(sum(counts),n);
 let spent=0n,normalReserved=0n,normalAssigned=0n,normalPaid=0n,stakePaid=0n;
 const normalByRole=[0n,0n,0n,0n],stakeByRole=[0n,0n,0n,0n];
 const stakeCounts=counts.map(c=>c*stakeShare/100n);
 const order=stakeReverse?[3,2,1,0]:[0,1,2,3];
 for(let day=1n;day<=365n;day++){
  // Synthetic eligible sinks per participant; no conversion or transfer credited.
  spent+=n*spend;
  const allowance=spent*24n/100n-normalReserved;
  const a=allocation(day,n,min(2900000n,100n+allowance));
  let cursor=0n,dayAssigned=0n;
  for(let i=0;i<4;i++){
   const amount=cohort(a,n,cursor,cursor+counts[i]);
   normalByRole[i]+=amount;dayAssigned+=amount;cursor+=counts[i];
  }
  assert.equal(dayAssigned,a.budget);
  normalAssigned+=a.budget;normalReserved+=max(0n,a.budget-100n);
  normalPaid+=a.budget*claimShare/100n;
  // Current stake bonus is immediate first-come, separately funded.
  let available=min(100000n,spent/100n-stakePaid);
  let dayStake=0n;
  for(const i of order){const pay=min(stakeCounts[i],available);available-=pay;stakeByRole[i]+=pay;dayStake+=pay;}
  stakePaid+=dayStake;
  assert(normalReserved<=spent*24n/100n&&stakePaid<=spent/100n);
  assert(normalReserved+stakePaid<=spent/4n&&normalPaid<=normalAssigned);
  assert(a.each<=3n&&a.budget+dayStake<=3000000n);
 }
 assert.equal(sum(normalByRole),normalAssigned);assert.equal(sum(stakeByRole),stakePaid);
 return {population:n,split,spend,stakeShare,claimShare,stakeReverse,spent,normalReserved,normalAssigned,normalPaid,normalOutstanding:normalAssigned-normalPaid,stakePaid,roles:roles.map((role,i)=>({role,participants:counts[i],normalAssigned:normalByRole[i],stakePaid:stakeByRole[i],eligibleStake:stakeCounts[i]}))};
}
const rewards=[],daily=[];
for(const n of populations){
 for(const participation of [20n,100n])for(const cap of [0n,2500n,10000n])for(const claims of [0n,50_00n,10000n])for(const wallet of [10n*U,500n*U])rewards.push(rewardModel(n,participation,cap,claims,wallet));
 for(const split of weights)for(const spend of [0n,4n,12n,20n])for(const stakeShare of [0n,50n,100n])for(const claimShare of [0n,50n,100n])for(const reverse of [false,true])daily.push(dailyModel(n,split,spend,stakeShare,claimShare,reverse));
}
// Compare ordering for actual bonus disparity, not a parity assertion.
let unequalOrderCases=0;
for(let i=0;i<daily.length;i+=2){
 const a=daily[i],b=daily[i+1];
 assert.equal(a.normalAssigned,b.normalAssigned);
 assert.equal(a.normalReserved,b.normalReserved);
 assert.equal(a.stakePaid,b.stakePaid);
 if(a.roles.some((r,j)=>r.stakePaid!==b.roles[j].stakePaid))unequalOrderCases++;
}
assert(unequalOrderCases>0,"model must expose first-come stake disparity");
const report={scope:"aggregate candidate invariant sensitivity, not signed execution or throughput",populations,rewardCases:rewards.length,dailyCases:daily.length,unequalOrderCases,rewards,daily,releaseAuthorized:false};
if(process.argv.length!==3)throw Error("Usage: node tokenomics-invariants.mjs REPORT.json");
writeFileSync(process.argv[2],JSON.stringify(report,serial,2)+"\n");
console.log("PASS",rewards.length,"60-season cases;",daily.length,"365-day cases;",unequalOrderCases,"stake order-sensitive pairs (known open fairness finding)");
