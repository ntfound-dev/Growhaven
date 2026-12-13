// Fixed-basket Chef expansion sensitivity, historical verified basket 16652669513.
// No new NPC sale revenue, no claim of actual production speed or liquidity.
import {writeFileSync} from "node:fs";
function simulate(weights,target,wheat,bread,extraCare,slots){
 const count=weights.map(x=>x*1000);
 const [f,r,c,m]=count;
 const sum=x=>x.reduce((a,b)=>a+b,0);
 const population=sum(count);
 const demand=population-c;
 const baseBread=c*6;
 // No additional wheat is bought from NPC: extra batches require real
 // Farmer output that would otherwise be sold to the NPC.
 const wheatSupply=f*14;
 const extra=Math.max(0,Math.min(c*Math.max(0,target-6),population-baseBread,wheatSupply-baseBread));
 const output=baseBread+extra;
 const own=c;
 const served=Math.min(demand,output-own);
 const allocation=[f,r,0,m].map(n=>served*n/demand);
 const bundles=Math.min(output,wheatSupply);
 const baselineBundles=Math.min(bundles,baseBread);
 const extraBundles=bundles-baselineBundles;
 if(extraBundles!==extra)throw Error("extra production lacks P2P wheat");
 const repairs=Math.min(r/10,m*12);
 const net=[88*f,96*r,90*c,84*m];
 net[0]+=(wheat-12)*bundles;
 net[2]+=(14-wheat)*baselineBundles-30*Math.min(baseBread,own+served)+bread*served-wheat*extra-extraCare*extra;
 for(let i=0;i<4;i++)net[i]-=bread*allocation[i];
 net[1]-=12*repairs;net[3]+=2*repairs;
 const grossNPC=168*f+174*r+180*c+120*m-12*bundles-30*Math.min(baseBread,own+served)-10*repairs;
 const eligibleSpent=68*f+72*r+84*c-14*baselineBundles;
 const care=12*f+6*r+6*c+12*m+extraCare*extra;
 const opportunity=24*m;
 if(Math.abs(sum(net)-(grossNPC-eligibleSpent-care-opportunity))>0.01)throw Error("conservation");
 const normal=Math.min(3*population,2900000,100+Math.floor(eligibleSpent*24/100));
 const bonus=Math.min(population/2,100000,Math.floor(eligibleSpent/100));
 const means=net.map((v,i)=>v/count[i]+(normal+bonus)/population);
 const sorted=[...means].sort((a,b)=>a-b),median=(sorted[1]+sorted[2])/2;
 const gap=Math.max(...means.map(v=>Math.abs(v-median)/median));
 const batches=Math.ceil(output/c/slots);
 return {weights,target,wheat,bread,extraCare,slots,output,extra,coverage:(own+served)/population,missed:population-own-served,means,gap,grossNPC,eligibleSpent,care,normal,bonus,recipeSecondsHealthy:batches*45,recipeSecondsLowNeeds:batches*55,wheatUnitsPerChef:2*output/c,additionalEnergyStartPerChef:3*extra/c};
}
function run(){
 const results=[];
 for(const weights of [[25,25,25,25],[60,20,10,10],[40,30,5,25]])for(const slots of [3,6])for(const extraCare of [0,2,4]){
  const rows=[];
  for(const target of [6,10,20])for(let wheat=12;wheat<=14;wheat++)for(let bread=15;bread<=40;bread++)rows.push(simulate(weights,target,wheat,bread,extraCare,slots));
  const full=rows.filter(x=>x.missed===0).sort((a,b)=>a.gap-b.gap);
  const best=full[0]||null;
  results.push({weights,slots,extraCare,best,passing:full.filter(x=>x.gap<=0.1).length,cases:rows.length,at27:rows.find(x=>x.target===20&&x.wheat===13&&x.bread===27)});
 }
 return results;
}
const results=run();
if(process.argv.length!==3)throw Error("Usage: node chef-capacity-sensitivity.mjs REPORT.json");
writeFileSync(process.argv[2],JSON.stringify({results},null,2)+"\n");
console.log("PASS Chef capacity sensitivity",results.reduce((s,x)=>s+x.cases,0),"cases");
