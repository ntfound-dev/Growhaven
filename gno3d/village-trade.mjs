import {createWorldWallet} from "./chain/world-wallet.mjs";
import {goods,fullGoods,fullSupplies,orderAction,barterAction} from "./chain/economy-contract.mjs";
import {validAddress} from "./chain/gno-rpc.mjs";
import {marketArt,marketCategory} from "./assets/market-art.mjs";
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
  resume:()=>task(async()=>{data=null;scope=null;scope=await api.resume();if(!pending())await load();}),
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
 let selected=null,working=false,marketView="buy",marketItem=null,quantity=1,compose=false,category="seeds";
 const msg=value=>{el("village-wallet-status").textContent=value;};
 function button(title,fn,disabled=false){const b=doc.createElement("button");b.type="button";b.textContent=title;b.disabled=disabled;b.onclick=fn;return b;}
 function section(title){const div=doc.createElement("section"),h=doc.createElement("h3");h.textContent=title;div.append(h);body.append(div);return div;}
 function line(parent,text){const p=doc.createElement("p");p.textContent=text;parent.append(p);}
 function field(parent,label,values,min,max,initial){const l=doc.createElement("label");l.textContent=label;const input=doc.createElement(values?"select":"input");if(values)for(const v of values){const o=doc.createElement("option");o.value=v;o.textContent=fullGoods.includes(v)||fullSupplies.includes(v)?itemName(v):v;input.append(o);}else{input.type="number";input.min=min;input.max=max;input.step=1;input.value=initial;input.required=true;}l.append(input);parent.append(l);return input;}
 function form(parent,fields,action,make,locked,title){const f=doc.createElement("form"),inputs=fields.map(x=>field(f,...x));const b=doc.createElement("button");b.type="submit";b.textContent=title;b.disabled=locked;f.append(b);f.onsubmit=e=>{e.preventDefault();try{void submit({action,args:make(inputs.map(x=>x.type==="number"?Number(x.value):x.value))});}catch(e){msg(e.message);}};parent.append(f);}
 async function task(fn){if(working)return;working=true;render();try{await fn();}catch(e){msg(e.message);}finally{working=false;render();onChange();}}
 function submit(command){return task(async()=>{msg("Approve in Adena.");try{const r=await session.submit(command);msg("Confirming your transaction…");if(!full){msg("Pending · check before another transaction.");return;}let receipt=await session.check();for(let i=0;i<5&&receipt.status==="pending";i++){await new Promise(resolve=>setTimeout(resolve,1200));receipt=await session.check();}msg(receipt.status==="confirmed"?(receipt.refreshFailed?"Trade complete. Sync to refresh your bag.":"Trade complete. Bag updated."):receipt.status==="failed"?"Transaction failed on Onyx.":"Still confirming. Check your transaction.");if(receipt.status!=="pending")onSettled();}catch(e){msg(session.state().pending?"Transaction needs review. Do not submit again.":e.message);}});}
 // Fixed prices are mirrored from the deployed World Full NPC contract.
 // All writes still use worldCall and wallet confirmation, never local balance mutation.
 const buyPrices={seed:4,vegetableSeed:5,cornSeed:7,corn:9,fertilizer:5,wheat:8,eggs:7,milk:8,vegetables:6,tomatoSeed:6,tomato:7,cabbageSeed:5,cabbage:10,carrotSeed:5,carrot:5,lettuceSeed:4,lettuce:7,bellPepperSeed:6,bellPepper:9,pumpkinSeed:8,pumpkin:13};
 const sellPrices={wheat:6,corn:7,eggs:5,milk:6,fertilizer:3,vegetables:4,wood:1,bread:15,breakfast:20,soup:17,tool:6,fence:4,parts:4,furniture:10,tomato:5,cabbage:8,carrot:3,lettuce:5,bellPepper:7,pumpkin:11};
 const itemName=item=>item==="seed"?"Wheat seeds":item.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,s=>s.toUpperCase()).replace(/ seed$/i," seeds");
 const stock=(inv,item)=>Number(inv[({seed:"seeds",cornSeed:"cornSeeds",vegetableSeed:"vegetableSeeds"})[item]??item]??0);
 const artFor=item=>{const img=doc.createElement("img");img.src=marketArt(item);img.alt="";img.width=72;img.height=66;img.decoding="async";img.className="market-art";return img;};
 function compactOrderList(parent,d,inv,account,locked){
  if(!d.orders.length)line(parent,"No requests yet. Post a request for supplies.");
  for(const o of d.orders){const a=doc.createElement("article");a.className="market-order";a.append(artFor(o.item));line(a,o.quantity+" "+itemName(o.item));line(a,o.reward+" Coin · "+o.status.toLowerCase());for(const cmd of stationCommands("market",o,inv,account,Math.floor(Date.now()/1000)))a.append(button(labels[cmd.action],()=>void submit(cmd),locked));parent.append(a);}
  if(d.nextOrder)parent.append(button("More requests",()=>void task(()=>session.refresh(d.nextOrder)),locked));
 }
 function market(s,inv,locked){
  const d=s.data,nav=doc.createElement("nav");nav.className="market-tabs";nav.setAttribute("aria-label","Market activities");
  for(const [id,title] of [["buy","Buy"],["sell","Sell"],["orders","Requests"],["barter","Barter"]]){
   const b=button(title,()=>{marketView=id;marketItem=null;quantity=1;compose=false;category=id==="buy"?"seeds":"all";render();});b.dataset.marketTab=id;b.setAttribute("aria-pressed",String(id===marketView));nav.append(b);
  }body.append(nav);
  const wallet=doc.createElement("div");wallet.className="market-balance";line(wallet,"◈ "+inv.coins+" Coin");line(wallet,"Bag "+(d.business?d.business.used+" / "+d.business.capacity:"")+" · "+inv.locked+" reserved");body.append(wallet);
  if(marketView==="buy"||marketView==="sell"){
   const buying=marketView==="buy",prices=buying?buyPrices:sellPrices,all=(buying?fullSupplies:fullGoods).filter(i=>prices[i]>0),items=buying?all:all.filter(i=>stock(inv,i)>0);
   const heading=section(buying?"Merchant’s stock":"From your harvest");heading.className="market-shop";
   if(!items.length){line(heading,"Your bag has no produce to sell yet.");return;}
   const filters=doc.createElement("nav");filters.className="market-categories";filters.setAttribute("aria-label","Goods categories");
   for(const [key,label] of [["all","All"],["seeds","Seeds"],["produce","Produce"],["supplies","Supplies"]]){if(key!=="all"&&!items.some(i=>marketCategory(i)===key))continue;const b=button(label,()=>{category=key;marketItem=null;quantity=1;render();});b.dataset.marketCategory=key;b.setAttribute("aria-pressed",String(category===key));filters.append(b);}heading.append(filters);
   const grid=doc.createElement("div");grid.className="market-items";
   for(const item of items.filter(i=>category==="all"||marketCategory(i)===category)){const tile=button("",()=>{marketItem=item;quantity=1;render();});tile.className="market-item";tile.dataset.marketItem=item;tile.setAttribute("aria-pressed",String(marketItem===item));const art=doc.createElement("span"),name=doc.createElement("strong"),price=doc.createElement("span"),owned=doc.createElement("small");art.className="market-item-art";art.append(artFor(item));name.textContent=itemName(item);price.className="market-price";price.textContent="◈ "+prices[item]+" Coin";owned.className="market-owned";owned.textContent=stock(inv,item)+" in bag";tile.append(art,name,price,owned);grid.append(tile);}heading.append(grid);
   if(marketItem&&items.includes(marketItem)){
    const item=marketItem,price=prices[item],max=Math.max(0,Math.min(12,buying?Math.floor(inv.coins/price):stock(inv,item),buying&&d.business?d.business.capacity-d.business.used:12));
    quantity=Math.max(1,Math.min(quantity,max||1));const tray=doc.createElement("div");tray.className="market-checkout";const title=doc.createElement("strong");title.textContent=itemName(item);const detail=doc.createElement("div");detail.className="market-checkout-item";detail.append(artFor(item),title);tray.append(detail);
    const step=doc.createElement("div");step.className="market-step";const n=doc.createElement("strong");n.textContent=String(quantity);step.append(button("−",()=>{quantity--;render();},locked||quantity<=1),n,button("+",()=>{quantity++;render();},locked||quantity>=max));tray.append(step);
    tray.append(button((buying?"Buy":"Sell")+" · "+price*quantity+" Coin",()=>void submit({action:buying?"BuySupply":"SellProduce",args:[item,quantity]}),locked||quantity>max));heading.insertBefore(tray,grid);
    if(!max)line(tray,buying?"Not enough Coin or bag space.":"Nothing available to sell.");
   }else line(heading,"Choose an item to trade.");
   line(heading,"Daily shop limits apply. Review the transaction in Adena.");return;
  }
  const orders=marketView==="orders",sec=section(orders?"Village requests":"Barter board");sec.className="market-board";
  sec.append(button(compose?"Back to board":orders?"＋ Post request":"＋ Offer exchange",()=>{compose=!compose;render();},locked));
  if(compose){
   const durations=["1 hour","6 hours","24 hours","3 days","7 days"],seconds=[3600,21600,86400,259200,604800];
   if(orders)form(sec,[["Item",fullGoods],["Quantity",null,1,100,1],["Reward (Coin)",null,1,100000,5],["Expires in",durations]],"CreateOrder",x=>[x[0],x[1],x[2],seconds[durations.indexOf(x[3])]],locked,"Post request");
   else form(sec,[["Give",fullGoods],["Receive",fullGoods.filter(x=>x!=="wheat").concat("wheat")],["Give quantity",null,1,100,1],["Receive quantity",null,1,100,1],["Expires in",durations]],"CreateBarter",x=>{if(x[0]===x[1])throw Error("Choose two different items.");return [x[0],x[1],x[2],x[3],seconds[durations.indexOf(x[4])]];},locked,"Post exchange");
   return;
  }
  if(orders){compactOrderList(sec,d,inv,s.scope.account,locked);return;}
  if(d.barterError)line(sec,"Barter board unavailable. Sync to retry.");else if(!d.barters?.rows.length)line(sec,"No exchanges yet. Offer something from your bag.");
  for(const b of d.barters?.rows??[]){const row=doc.createElement("article");row.className="market-order";const pair=doc.createElement("div");pair.className="market-exchange-art";pair.append(artFor(b.give),doc.createTextNode("⇄"),artFor(b.want));row.append(pair);line(row,b.giveQty+" "+itemName(b.give)+" ↔ "+b.wantQty+" "+itemName(b.want));line(row,b.status.toLowerCase());const action=barterAction(b,inv,s.scope.account,Math.floor(Date.now()/1000));if(action)row.append(button({AcceptBarter:"Accept exchange",CancelBarter:"Cancel exchange",ExpireBarter:"Expire exchange"}[action],()=>void submit({action,args:[b.id]}),locked));sec.append(row);}
  if(d.barters?.next)sec.append(button("More exchanges",()=>void task(()=>session.olderBarters()),locked));
 }
 function render(){
  const s=session.state(),p=s.pending,d=s.data,inv=d?{...d.inventory,...(full?d.business?.stock:{})}:null,locked=working||s.busy||!!p||!inv?.claimed;
  el("village-connect").hidden=!!s.scope;el("village-connect").disabled=working||s.busy||!!p;
  el("village-refresh").hidden=!!d||!s.scope;el("village-refresh").disabled=working||s.busy||!!p||!s.scope;
  el("village-receipt").hidden=p?.state!=="hash";el("village-receipt").disabled=working||s.busy;
  el("village-review").hidden=p?.state!=="request";el("village-reviewed").disabled=working||s.busy;
  el("village-account").textContent=s.scope?s.scope.account:"Not connected";el("village-account").hidden=!!s.scope&&!p;el("village-account").title=s.scope?.account??"";
  el("village-wallet-label").textContent=p?"Transaction review":s.scope?"Wallet connected":"Connect your wallet";
  el("village-wallet-card").classList.toggle("wallet-compact",!!s.scope&&!p&&!!d);
  el("village-pending").textContent=p?.state==="hash"?p.hash:"";
  root.hidden=!p&&(!selected||!["market","quests","well","assets"].includes(selected.id));
  body.replaceChildren();
  if(root.hidden||!selected||!s.scope||p)return;
  if(!inv?.claimed){line(body,d?"Claim your World farm before trading.":"Refresh your World profile.");return;}
  if(full&&selected.id==="market"){market(s,inv,locked);return;}
  line(body,inv.coins+" Coin · "+inv.locked+" reserved");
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
 return {select(s){if(selected?.id!==s?.id){marketView="buy";marketItem=null;quantity=1;compose=false;category="seeds";}selected=s;render();},state:session.state,
  resume:()=>task(async()=>{msg("Checking your existing wallet…");try{await session.resume();msg(session.state().pending?"Review your previous transaction.":"Ready to trade.");}catch(e){msg(session.state().scope?"Wallet connected. Sync to load your bag.":"Connect Adena to trade.");}}),
  sync:()=>task(async()=>{if(session.state().scope&&!session.state().pending){await session.refresh();msg("Bag updated.");}})};
}
