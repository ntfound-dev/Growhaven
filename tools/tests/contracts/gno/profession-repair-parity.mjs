// Full meal coverage; voluntary paid tool repair demand sensitivity.
// rates = hypothetical repairs per ten owners/day; not measured wear.
import {writeFileSync} from "node:fs";
function simulate(weights,pair,bread,price,rates,extraCare){
 const count=weights.map(x=>1000*x),[f,r,c,m]=count,pop=count.reduce((a,b)=>a+b,0);
 const base=c*6,extra=Math.max(0,pop-base),out=base+extra,served=pop-c;
 const bundles=out;if(bundles>14*f)return null;
 const jobsBy=[f,r,c].map((x,i)=>x*rates[i]/10);
 const jobs=jobsBy.reduce((a,b)=>a+b,0);
 if(jobs>12*m)return null;
 const net=[88*f+(pair-12)*bundles,96*r,90*c+(14-pair)*base-30*Math.min(base,pop)+bread*served-pair*extra-extraCare*extra,84*m+(price-10)*jobs];
 for(const i of [0,1,3])net[i]-=bread*count[i];
 for(let i=0;i<3;i++)net[i]-=price*jobsBy[i];
 const grossNPC=168*f+174*r+180*c+120*m-12*bundles-30*Math.min(base,pop)-10*jobs;
 const spent=68*f+72*r+84*c-14*base;
 const care=12*f+6*r+6*c+12*m+extraCare*extra,opportunity=24*m;
 if(Math.abs(net.reduce((a,b)=>a+b,0)-(grossNPC-spent-care-opportunity))>0.01)throw Error("Coin flow");
 const normal=Math.min(pop*3,2900000,100+Math.floor(spent*24/100)),bonus=Math.min(pop/2,100000,Math.floor(spent/100));
 const means=net.map((v,i)=>v/count[i]+(normal+bonus)/pop),hi=Math.max(...means),lo=Math.min(...means);
 return {weights,pair,bread,price,rates,extraCare,means,gap:(hi-lo)/hi,jobs,outputPerChef:out/c,normal,bonus};
}
function run(){
 const results=[];
 for(const weights of [[25,25,25,25],[60,20,10,10],[40,30,5,25]])for(const extraCare of [0,2,4]){
  let best=null,passing=0,cases=0;
  for(let pair=12;pair<=14;pair++)for(let bread=15;bread<=32;bread++)for(let price=12;price<=24;price++)for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=6;c++){
   const x=simulate(weights,pair,bread,price,[a,b,c],extraCare);if(!x)continue;cases++;
   if(x.gap<=.05)passing++;if(!best||x.gap<best.gap)best=x;
  }
  results.push({weights,extraCare,cases,passing,best});
 }
 return results;
}
const results=run();
if(process.argv.length!==3)throw Error("Usage: node profession-repair-parity.mjs REPORT.json");
writeFileSync(process.argv[2],JSON.stringify({results},null,2)+"\n");
console.log("PASS repair parity sensitivity",results.reduce((a,x)=>a+x.cases,0),"cases");
