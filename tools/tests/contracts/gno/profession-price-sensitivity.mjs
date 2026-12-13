// Fixed-basket price sensitivity using verified recurring capital-100, 3600s portfolio.
// Farmer 88, Rancher 96, Chef 90, Craftsman opportunity-adjusted 84.
// Historic signed quote fixture: artifact 16652669513. Not executable gameplay.
import {writeFileSync} from "node:fs";
function simulate(weights,wheat,bread,parts,participation=100,staked=false){
 const count=weights.map(n=>1000*n*participation/100);
 const [f,r,c,m]=count;
 const baseline=[88,96,90,84];
 const net=baseline.map((v,i)=>v*count[i]);
 const wheatBundles=Math.min(f*14,c*6);
 const own=c;
 const demand=f+r+m;
 const served=Math.min(demand,c*5);
 const servedBy=[f,r,0,m].map(n=>demand?served*n/demand:0);
 const repairs=Math.min(r/10,m*12);
 net[0]+=(wheat-12)*wheatBundles;
 net[2]+=(14-wheat)*wheatBundles-30*own+(bread-30)*served;
 for(let i=0;i<4;i++)net[i]-=bread*servedBy[i];
 net[3]+=(parts-10)*repairs;net[1]-=parts*repairs;
 const grossNPC=168*f+174*r+180*c+120*m-12*wheatBundles-30*(own+served)-10*repairs;
 const eligibleSpent=68*f+72*r+84*c-14*wheatBundles;
 const care=12*f+6*r+6*c+12*m;
 const opportunity=24*m;
 const sum=x=>x.reduce((a,b)=>a+b,0);
 if(Math.abs(sum(net)-(grossNPC-eligibleSpent-care-opportunity))>0.01)throw Error("trade conservation");
 const population=sum(count);
 // First day allocation only, all wallets eligible. Conservative: care
 // not credited to recycled budget; no NFT discount or extra output.
 const normal=Math.min(3*population,2900000,100+Math.floor(eligibleSpent*24/100));
 const bonus=staked?Math.min(population/2,100000,Math.floor(eligibleSpent/100)):0;
 const means=net.map((x,i)=>x/count[i]+(normal+bonus)/population);
 const sorted=[...means].sort((a,b)=>a-b);
 const median=(sorted[1]+sorted[2])/2;
 const gap=Math.max(...means.map(v=>Math.abs(v-median)/median));
 return {weights,wheat,bread,parts,participation,staked,means,gap,missedMeals:demand-served,normal,bonus,grossNPC,eligibleSpent,care,opportunity};
}
function run(){
 const groups=[];
 for(const weights of [[25,25,25,25],[60,20,10,10],[40,30,5,25]])for(const participation of [20,100])for(const staked of [false,true]){
  const rows=[];
  for(let wheat=12;wheat<=14;wheat++)for(let bread=15;bread<=40;bread++)for(let parts=10;parts<=12;parts++)rows.push(simulate(weights,wheat,bread,parts,participation,staked));
  rows.sort((a,b)=>a.gap-b.gap);
  const baseline=rows.find(x=>x.wheat===13&&x.bread===22&&x.parts===11);
  groups.push({weights,participation,staked,baseline,best:rows[0],passing:rows.filter(x=>x.gap<=0.1).length,cases:rows.length});
 }
 return groups;
}
const groups=run();
if(process.argv.length!==3)throw Error("Usage: node profession-price-sensitivity.mjs REPORT.json");
writeFileSync(process.argv[2],JSON.stringify({groups},null,2)+"\n");
console.log("PASS price sensitivity",groups.reduce((s,g)=>s+g.cases,0),"cases; no live parity certification");
