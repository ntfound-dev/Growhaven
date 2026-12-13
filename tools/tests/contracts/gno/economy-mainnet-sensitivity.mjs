// Mainnet aggregate accounting sensitivity. Not an executable game or staking implementation.
import {readFileSync,writeFileSync} from "node:fs";
function simulate(rows,population,days,weights,participation,nftPercent,stakeBonus){
 const roles=["Farmer","Rancher","Chef","Craftsman"];
 const count=roles.map((r,i)=>Math.floor(population*weights[i]/100*participation/100));
 const enhanced=count.map(n=>Math.floor(n/2));
 const gross=roles.map((r,i)=>rows[r].gross*count[i]);
 const material=roles.map((r,i)=>rows[r].material_spending*count[i]-Math.floor(rows[r].material_spending*nftPercent/100)*enhanced[i]);
 const care=roles.map((r,i)=>rows[r].care_spending*count[i]);
 const opportunity=roles.map((r,i)=>(rows[r].net_cash-rows[r].opportunity_adjusted)*count[i]);
 const sum=x=>x.reduce((a,b)=>a+b,0);
 const net=roles.map(()=>0);
 let issued=0,spent=0,modeledCare=0,missed=0,questPaid=0,recycled=0,meals=0,taskClaims=0;
 const wheatBundles=Math.min(count[0]*Math.floor(rows.Farmer.sold.wheat/2),count[2]*rows.Chef.sold.bread);
 const breadAvailable=count[2]*rows.Chef.sold.bread;
 const own=Math.min(count[2],breadAvailable);
 // One daily meal demand per active player, not a nutrition simulation.
 const customers=[0,1,3];const demand=sum(customers.map(i=>count[i]));
 const served=Math.min(demand,breadAvailable-own);
 const allocation=roles.map(()=>0);
 for(const i of customers)allocation[i]=demand?Math.floor(served*count[i]/demand):0;
 for(let remaining=served-sum(allocation);remaining>0;){for(const i of customers){if(remaining&&allocation[i]<count[i]){allocation[i]++;remaining--;}}}
 // Optional actual parts substitution: one purchase per ten Ranchers.
 const repairs=Math.min(Math.floor(count[1]/10),count[3]*rows.Craftsman.sold.parts);
 for(let day=0;day<days;day++){
  const flow=gross.map((g,i)=>g-material[i]-care[i]);
  // Wheat P2P at 13 for two replaces NPC payment 12 and cost 14.
  flow[0]+=wheatBundles;flow[2]+=wheatBundles;
  // Bread P2P at 22 replaces NPC 30. Chef own meal foregoes NPC sale.
  flow[2]-=30*own+8*served;
  for(const i of customers)flow[i]-=22*allocation[i];
  // Part P2P at 11 replaces 10 NPC revenue; buyer actually pays 11.
  flow[3]+=repairs;flow[1]-=11*repairs;
  const dailyIssued=sum(gross)-12*wheatBundles-30*(own+served)-10*repairs;
  const dailySpent=sum(material)-14*wheatBundles;
  if(dailyIssued<0||dailySpent<0)throw Error("negative ledger");
  spent+=dailySpent;
  // One task per active worker, replacing the daily reward rather than
  // stacking another faucet. This is an upper-bound eligibility assumption.
  // Round-robin allocation by profession and stake cohort, with proportional
  // budget shares; no first-come order. Unused remainder stays unissued.
  const budget=Math.min(3000000,100+Math.max(0,Math.floor(spent/4)-recycled));
  const requested=count.map((n,i)=>3*n+stakeBonus*enhanced[i]);
  const total=sum(requested);
  const rewards=requested.map(n=>total<=budget?n:Math.floor(n*budget/total));
  const payout=sum(rewards);
  // Aggregate budget sensitivity, NOT a per-wallet executable claim allocator.
  // Report full-claim equivalent only when all modeled requests can be paid.
  if(total<=budget)taskClaims+=sum(count);
  recycled+=Math.max(0,payout-100);
  if(recycled>Math.floor(spent/4)||payout>budget)throw Error("quest budget");
  questPaid+=payout;issued+=dailyIssued+payout;modeledCare+=sum(care);
  for(let i=0;i<4;i++)net[i]+=flow[i]+rewards[i];
  missed+=demand-served;meals+=own+served;
  if(sum(net)!==issued-spent-modeledCare)throw Error("Coin conservation");
 }
 const perRole=Object.fromEntries(roles.map((r,i)=>[r,count[i]?(net[i]-opportunity[i]*days)/count[i]/days:null]));
 const values=Object.values(perRole).filter(v=>v!==null).sort((a,b)=>a-b);
 const mid=(values[1]+values[2])/2;
 const gap=mid>0?Math.max(...values.map(v=>Math.abs(v-mid)/mid)):null;
 return {population,days,weights,participation,nftPercent,stakeBonus,active:sum(count),perRole,gap,issued,spent,modeledCare,netCoin:sum(net),missed,meals,questPaid,fullyFundedTaskClaims:taskClaims,conversionCeilingGrow:100*Math.ceil(days/30),conversionWalletsAtFullCapPerEpoch:100};
}
function run(portfolio){
 const case_=portfolio.results.find(x=>x.stock_mode==="recurring"&&x.capital===100&&x.window_seconds===3600&&x.scenario==="maintained production");
 if(!case_)throw Error("Missing maintained signed portfolio");
 const rows=Object.fromEntries(case_.rows.map(x=>[x.role,x]));
 if(Object.keys(rows).length!==4||rows.Farmer.sold.wheat!==28||rows.Chef.sold.bread!==6||rows.Craftsman.sold.parts!==12)throw Error("Unexpected portfolio baseline");
 const cases=[];
 for(const [pop,days] of [[100,30],[1000,90],[10000,180],[100000,365]])for(const weights of [[25,25,25,25],[60,20,10,10],[40,30,5,25]])for(const participation of [20,100])for(const [nft,stake] of [[0,0],[5,0],[5,1],[10,1]])cases.push(simulate(rows,pop,days,weights,participation,nft,stake));
 return cases;
}
if(process.argv.length!==4)throw Error("Usage: node economy-mainnet-sensitivity.mjs PORTFOLIO.json REPORT.json");
const cases=run(JSON.parse(readFileSync(process.argv[2],"utf8")));
writeFileSync(process.argv[3],JSON.stringify({scope:"fixed recurring capital-100 baskets; aggregate hypothetical policies",cases},null,2)+"\n");
console.log("PASS aggregate accounting",cases.length,"cases; no mainnet parity or demand certification");
