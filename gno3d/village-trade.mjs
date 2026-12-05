import {createWorldWallet} from "./chain/world-wallet.mjs";
import {goods,fullGoods,fullSupplies,orderAction,barterAction} from "./chain/economy-contract.mjs";
import {validAddress} from "./chain/gno-rpc.mjs";
// The live World contract is authoritative; all displayed permissions are hints.
export function stationCommands(id,record,inventory,account,now){
 if(!inventory?.claimed)return [];
 if(id==="quests"||id==="market"){const action=orderAction(record,inventory,account,now);return action?[{action,args:[record.id]}]:[];}
 if(id==="assets"&&record?.kind==="hen"&&record.owner===account){
  if(record.ready===0)return [...(inventory.corn>0?[{action:"FeedHen",args:[record.id]}]:[]),{action:"TransferAsset",args:[record.id]}];
  if(record.ready<=now)return [{action:"CollectHen",args:[record.id]}];
 }
 return [];
}
export function createVillageSession(api=createWorldWallet(),barterReader=null){
 let scope=null,data=null,busy=false;
 const pending=()=>scope?api.recovery(scope):null;
 const state=()=>({scope,data,busy,pending:pending()});
 async function task(fn){if(busy)throw Error("Another request is in progress");busy=true;try{return await fn();}finally{busy=false;}}
 async function load(orderBefore,assetBefore){data=null;if(!scope||pending())throw Error("Resolve the wallet request first");data=await api.read(scope,orderBefore,assetBefore);if(barterReader){try{data={...data,barters:await barterReader.barters()};}catch(e){data={...data,barterError:e.message};}}return data;}
 return {state,
  connect:()=>task(async()=>{data=null;scope=null;scope=await api.connect();if(!pending())await load();}),
  refresh:(o,a)=>task(()=>load(o,a)),
  olderBarters:()=>task(async()=>{if(!barterReader||!data?.barters?.next||pending())throw Error("No older offers");data={...data,barters:await barterReader.barters(data.barters.next)};}),
  submit:(command)=>task(async()=>{if(!data?.inventory.claimed||pending())throw Error("Claim and refresh your World farm first");try{return await api.submit(scope,command);}finally{if(pending())data=null;}}),
  check:()=>task(async()=>{const p=pending();if(p?.state!=="hash")throw Error("No pending hash");const receipt=await api.receipt(scope,p.hash);if(receipt.status!=="pending"){try{await load();}catch{return {...receipt,refreshFailed:true};}}return receipt;}),
  review:()=>task(async()=>{api.acknowledgeUnknown(scope);await load();})
 };
}
const labels={AcceptOrder:"Accept",DeliverOrder:"Deliver",CancelOrder:"Cancel & refund",ExpireOrder:"Expire & refund",FeedHen:"Feed hen",CollectHen:"Collect eggs",TransferAsset:"Transfer idle hen",BuyHen:"Buy hen · 12 Coin"};
export function mountVillageTrade({doc=document,session=createVillageSession(),full=false,onChange=()=>{},onSettled=()=>{}}={}){
 const el=id=>doc.getElementById(id),root=el("village-trade"),body=el("village-trade-body");
 let selected=null,working=false;
 const msg=value=>{el("village-wallet-status").textContent=value;};
 function button(title,fn,disabled=false){const b=doc.createElement("button");b.type="button";b.textContent=title;b.disabled=disabled;b.onclick=fn;return b;}
 function section(title){const div=doc.createElement("section"),h=doc.createElement("h3");h.textContent=title;div.append(h);body.append(div);return div;}
 function line(parent,text){const p=doc.createElement("p");p.textContent=text;parent.append(p);}
 function field(parent,label,values,min,max,initial){const l=doc.createElement("label");l.textContent=label;const input=doc.createElement(values?"select":"input");if(values)for(const v of values){const o=doc.createElement("option");o.value=v;o.textContent=v;input.append(o);}else{input.type="number";input.min=min;input.max=max;input.step=1;input.value=initial;input.required=true;}l.append(input);parent.append(l);return input;}
 function form(parent,fields,action,make,locked,title){const f=doc.createElement("form"),inputs=fields.map(x=>field(f,...x));const b=doc.createElement("button");b.type="submit";b.textContent=title;b.disabled=locked;f.append(b);f.onsubmit=e=>{e.preventDefault();void submit({action,args:make(inputs.map(x=>x.type==="number"?Number(x.value):x.value))});};parent.append(f);}
 async function task(fn){if(working)return;working=true;render();try{await fn();}catch(e){msg(e.message);}finally{working=false;render();onChange();}}
 function submit(command){return task(async()=>{msg("Approve this World transaction in Adena.");try{const r=await session.submit(command);msg("Pending · "+r.hash+" · Check before another transaction.");}catch(e){msg(session.state().pending?"Unresolved wallet request. Review Adena history; do not resend.":e.message);}});}
 function render(){
  const s=session.state(),p=s.pending,d=s.data,inv=d?{...d.inventory,...(full?d.business?.stock:{})}:null,locked=working||s.busy||!!p||!inv?.claimed;
  el("village-connect").disabled=working||s.busy||!!p;
  el("village-refresh").disabled=working||s.busy||!!p||!s.scope;
  el("village-receipt").hidden=p?.state!=="hash";el("village-receipt").disabled=working||s.busy;
  el("village-review").hidden=p?.state!=="request";el("village-reviewed").disabled=working||s.busy;
  el("village-account").textContent=s.scope?s.scope.account:"No wallet connected";
  el("village-pending").textContent=p?.state==="hash"?p.hash:"";
  root.hidden=!p&&(!selected||!["market","quests","well","assets"].includes(selected.id));
  body.replaceChildren();
  if(root.hidden||!selected||!s.scope||p)return;
  if(!inv?.claimed){line(body,d?"Claim your World farm before trading.":"Refresh your World profile.");return;}
  line(body,inv.coins+" Coin · "+inv.locked+" locked");
  if(selected.id==="market"){
   const sec=section("NPC exchange");
   form(sec,[["Supply",full?fullSupplies:["cornSeed","corn","fertilizer"]],["Quantity",null,1,12,1]],"BuySupply",x=>x,locked,"Buy supply");
   form(sec,[["Produce",full?fullGoods:goods],["Quantity",null,1,12,1]],"SellProduce",x=>x,locked,"Sell produce");
   line(sec,"Contract daily quota and fixed prices apply.");
  }
  if(selected.id==="quests"||selected.id==="market"){
   const sec=section("Request supplies");
   form(sec,[["Item",full?fullGoods:goods],["Quantity",null,1,100,1],["Total reward (Coin)",null,1,100000,5],["Deadline (seconds)",null,60,604800,3600]],"CreateOrder",x=>x,locked,"Post order");
   const list=section("Player orders · "+d.orders.length+" / "+d.orderCount);
   for(const o of d.orders){const a=doc.createElement("article");line(a,"#"+o.id+" · "+o.quantity+" "+o.item+" · "+o.reward+" Coin · "+o.status);
    for(const cmd of stationCommands(selected.id,o,inv,s.scope.account,Math.floor(Date.now()/1000)))a.append(button(labels[cmd.action],()=>void submit(cmd),locked));list.append(a);}
   list.append(button("Latest",()=>void task(()=>session.refresh()),locked),button("Older",()=>void task(()=>session.refresh(d.nextOrder)),locked||!d.nextOrder));
   if(full){const exchange=section("Barter exchange");form(exchange,[["Offer",fullGoods],["Request",fullGoods],["Offer quantity",null,1,100,1],["Request quantity",null,1,100,1],["Deadline (seconds)",null,60,604800,3600]],"CreateBarter",x=>x,locked,"Post exchange");if(d.barterError)line(exchange,"Barter read unavailable: "+d.barterError);else if(!d.barters?.rows.length)line(exchange,"No offers in this page.");for(const b of d.barters?.rows??[]){const row=doc.createElement("article");line(row,"#"+b.id+" · "+b.giveQty+" "+b.give+" for "+b.wantQty+" "+b.want+" · "+b.status);const action=barterAction(b,inv,s.scope.account,Math.floor(Date.now()/1000));if(action)row.append(button({AcceptBarter:"Accept exchange",CancelBarter:"Cancel exchange",ExpireBarter:"Expire exchange"}[action],()=>void submit({action,args:[b.id]}),locked));exchange.append(row);}exchange.append(button("Latest offers",()=>void task(()=>session.refresh()),locked),button("Older offers",()=>void task(()=>session.olderBarters()),locked||!d.barters?.next));}
  }
  if(selected.id==="well"){
   const sec=section("Character needs");const n=d.needs;line(sec,"Energy "+n.energy+" · Satiety "+n.satiety+" · Hydration "+n.hydration);
   for(const [a,title] of [["rest","Rest"],["sleep","Sleep"],["water","Drink water"],["basicMeal","Basic meal"],["egg","Eat egg"],["milk","Drink milk"]])sec.append(button(title,()=>void submit({action:"Recover",args:[a]}),locked||(a==="egg"&&!inv.eggs)||(a==="milk"&&!inv.milk)));
  }
  if(selected.id==="assets"){
   const sec=section(full?"Productive animals":"Productive hens");sec.append(button(labels.BuyHen,()=>void submit({action:"BuyHen",args:[]}),locked||inv.coins<12));
   if(full){sec.append(button("Buy cow · 24 Coin",()=>void submit({action:"BuyCow",args:[]}),locked||inv.coins<24));const link=doc.createElement("a");link.href="./asset-catalog.html?realm=full";link.textContent="NFT player market ↗";sec.append(link);line(sec,"Animal care and ownership are managed separately. The contract enforces capacity and listing locks.");}
   for(const a of full?[]:d.assets){const row=doc.createElement("article");line(row,"Hen #"+a.id+" · "+(a.owner===s.scope.account?"Yours":a.owner)+" · "+(a.ready?"Production active":"Idle"));
    for(const c of stationCommands("assets",a,inv,s.scope.account,Math.floor(Date.now()/1000))){
     if(c.action==="TransferAsset"){const input=doc.createElement("input");input.placeholder="Recipient Onyx address";input.setAttribute("aria-label","Recipient Onyx address");input.autocomplete="off";row.append(input,button(labels[c.action],()=>{const to=input.value.trim();if(!validAddress(to)||to===s.scope.account){msg("Enter a different valid Onyx recipient.");return;}if(confirm("Transfer hen #"+a.id+" to "+to+"?"))void submit({action:c.action,args:[a.id,to]});},locked));}
     else row.append(button(labels[c.action],()=>void submit(c),locked));
    }sec.append(row);}
   if(!full)sec.append(button("Latest",()=>void task(()=>session.refresh()),locked),button("Older",()=>void task(()=>session.refresh(undefined,d.nextAsset)),locked||!d.nextAsset));
  }
 }
 el("village-connect").onclick=()=>void task(async()=>{await session.connect();msg(session.state().pending?"Recovered wallet request. Check it before continuing.":"World wallet connected.");});
 el("village-refresh").onclick=()=>void task(async()=>{await session.refresh();msg("World profile refreshed.");});
 el("village-receipt").onclick=()=>void task(async()=>{const r=await session.check();msg(r.status+(r.height?" · block "+r.height:"")+(r.refreshFailed?" · refresh required":""));if(r.status!=="pending")onSettled();});
 el("village-reviewed").onclick=()=>void task(async()=>{if(!el("village-review-check").checked)throw Error("Review Adena activity first.");await session.review();el("village-review-check").checked=false;msg("Wallet reviewed. No transaction resent.");});
 window.addEventListener("beforeunload",e=>{if(working||session.state().pending){e.preventDefault();e.returnValue="";}});
 return {select(s){selected=s;render();},state:session.state};
}
