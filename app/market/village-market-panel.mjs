import {MARKET_DEPARTMENTS,inMarketDepartment} from "./market-departments.mjs?rev=general-market";
import {pricedScene} from "../chain/village-session.mjs";
import {fullGoods,fullSupplies} from "../chain/economy-contract.mjs";
import {npcQuotaLeft,npcTradeMax} from "../chain/npc-market.mjs";
import {v013NpcBuy,v013NpcSell} from "../chain/coin-catalog-v013.mjs";
import {conversionCommand,formatGrow} from "../chain/coin-conversion.mjs";
import {renderMarketBalance,renderMarketQuota,renderConversionSummary} from "../village/village-market-ui.mjs";
import {marketCategory} from "./market-art.mjs";
import {mountTradeBoard} from "../village/trade-board.mjs";
import {mountCoinServices} from "./coin-services-v013-ui.mjs";

export const marketTabs=(station,v012=false)=>station==="quests"?[["orders","Requests"],["barter","Barter"]]:[["buy","Buy"],["sell","Sell"],...(!v012?[["convert","Convert"]]:[])];
 // Fixed prices are mirrored from the deployed World Full NPC contract.
 // All writes still use worldCall and wallet confirmation, never local balance mutation.
 const buyPrices={seed:4,vegetableSeed:5,cornSeed:7,corn:9,fertilizer:5,wheat:8,eggs:7,milk:8,vegetables:6,tomatoSeed:6,tomato:7,cabbageSeed:5,cabbage:10,carrotSeed:5,carrot:5,lettuceSeed:4,lettuce:7,bellPepperSeed:6,bellPepper:9,pumpkinSeed:8,pumpkin:13};
 const sellPrices={wheat:6,corn:7,eggs:5,milk:6,fertilizer:3,vegetables:4,wood:1,bread:15,breakfast:20,soup:17,tool:6,fence:4,parts:4,furniture:10,tomato:5,cabbage:8,carrot:3,lettuce:5,bellPepper:7,pumpkin:11};

export function resetConfirmedBoard(boardUI,command){const kind=["CreateOrder","CreateWorkshopOrder"].includes(command.action)?"orders":command.action==="CreateBarter"?"barter":null;if(kind){boardUI[kind].compose=false;boardUI[kind].draft=null;boardUI[kind].pick=null;}}

export function createVillageMarketPanel({doc,body,button,render,task,session,submit,section,line,itemName,stock,artFor,v012,getSelected,isWorking}){
 let marketView="buy",marketItem=null,quantity=1,category="seeds";
 const boardUI={orders:{compose:false,filter:"active",draft:null,pick:null},barter:{compose:false,filter:"active",draft:null,pick:null}};
 function renderMarket(s,inv,locked){
  const selected=getSelected();
  const d=s.data??s.displayData,nav=doc.createElement("nav");nav.className="market-tabs";nav.setAttribute("aria-label","Market activities");
  const tabs=marketTabs(selected.id,v012);if(selected.id==="market"&&pricedScene(s.scope?.realm))tabs.push(["services","Player services"]);
  for(const [id,title] of tabs){
   const b=button(title,()=>{marketView=id;marketItem=null;quantity=1;category=selected.marketHall?"all":id==="buy"?"seeds":"all";render();if(id==="convert"&&!locked&&!v012)void task(()=>session.readConversion());});b.dataset.marketTab=id;b.setAttribute("aria-pressed",String(id===marketView));nav.append(b);
  }if(!(v012&&selected.id==="quests"))body.append(nav);
  if(!(v012&&selected.id==="quests"))body.append(renderMarketBalance(doc,inv,d.business,!!s.pending));
  if(marketView==="services"&&selected.id==="market"&&pricedScene(s.scope?.realm)){mountCoinServices({doc,container:body,scope:s.scope,inv,business:d.business,locked,submit:command=>void submit(command),canSubmit:()=>{const current=session.state();return getSelected()?.id==="market"&&current.scope?.account===s.scope.account&&current.scope?.realm===s.scope.realm&&!isWorking()&&!current.busy&&!current.pending&&!!current.data?.inventory.claimed;}});return;}
  if(marketView==="convert"){
   const sec=section("Convert");sec.className="coin-conversion";const c=s.conversion,cmd=conversionCommand(c);
   sec.append(renderConversionSummary(doc,{state:c,coins:inv.coins,command:cmd,working:isWorking(),formatGrow}));
   const controls=doc.createElement("div");controls.className="conversion-controls";
   controls.append(button(cmd?"Convert to GROW":"Conversion unavailable",()=>{if(cmd)void submit(cmd);},locked||!cmd),button("Refresh quote",()=>void task(()=>session.readConversion()),locked));
   sec.append(controls);
   const note=doc.createElement("small");note.className="conversion-note";note.textContent="Seasonal testnet quotes only";sec.append(note);return;
  }
  if(marketView==="buy"||marketView==="sell"){
   const general=!!selected.marketHall,match=(item,key)=>general?inMarketDepartment(item,key):key==="all"||marketCategory(item)===key;
   const buying=marketView==="buy",v013=pricedScene(s.scope?.realm),prices=v013?(buying?v013NpcBuy:v013NpcSell):(buying?buyPrices:sellPrices),all=(v013?Object.keys(prices):buying?fullSupplies:fullGoods).filter(i=>prices[i]>0),items=buying?all:all.filter(i=>stock(inv,i)>0);
   const heading=doc.createElement("section");heading.className="market-shop";heading.setAttribute("aria-label",buying?"Shop supplies":"Sell harvest");body.append(heading);
   const quota=d.npcQuota,left=npcQuotaLeft(quota,buying);
   heading.append(renderMarketQuota(doc,{quota,left,buying}));
   if(!items.length&&!general){const empty=doc.createElement("div"),title=doc.createElement("strong");empty.className="market-empty";title.textContent="No goods to sell";empty.append(artFor("wheat"),title);line(empty,"Harvest crops or make goods to sell here.");heading.append(empty);return;}
   const filters=doc.createElement("nav");filters.className="market-categories";filters.setAttribute("aria-label","Goods categories");
   for(const [key,label] of (general?[["all","All"],...MARKET_DEPARTMENTS.map(d=>[d.id,d.label])]:[["all","All"],["seeds","Seeds"],["produce","Produce"],["supplies","Supplies"]])){if(!general&&key!=="all"&&!items.some(i=>match(i,key)))continue;const b=button(label,()=>{category=key;marketItem=null;quantity=1;render();});b.dataset.marketCategory=key;b.setAttribute("aria-pressed",String(category===key));filters.append(b);}heading.append(filters);
   const grid=doc.createElement("div");grid.className="market-items";
   const shown=items.filter(i=>match(i,category));
   if(general&&!shown.length){const empty=doc.createElement("p");empty.className="market-department-note";empty.textContent=category==="daily"&&buying?"No NPC-priced meals or drinks in this category. Find a Chef in Player services or visit a cafe.":buying?"No NPC-priced stock in this department. Check player requests and barter.":"No eligible goods in your bag for this department.";heading.append(empty);}
   if(general&&category==="daily"&&buying&&tabs.some(([id])=>id==="services"))heading.append(button("Find a Chef",()=>{marketView="services";marketItem=null;render();}));
   for(const item of shown){const tile=button("",()=>{marketItem=item;quantity=1;render();});tile.className="market-item";tile.dataset.marketItem=item;tile.setAttribute("aria-pressed",String(marketItem===item));const art=doc.createElement("span"),name=doc.createElement("strong"),price=doc.createElement("span"),owned=doc.createElement("small");art.className="market-item-art";art.append(artFor(item));name.textContent=itemName(item);price.className="market-price";price.textContent=prices[item]+" Coin";owned.className="market-owned";owned.textContent=stock(inv,item)+" owned";const info=doc.createElement("span");info.className="market-item-info";info.append(name,price,owned);tile.append(art,info);grid.append(tile);}heading.append(grid);
   if(marketItem&&items.includes(marketItem)){
    const item=marketItem,price=prices[item],max=npcTradeMax({quota,buying,price,stock:stock(inv,item),coins:inv.coins,capacity:d.business?.capacity,used:d.business?.used});
    quantity=max===0?0:Math.max(1,Math.min(quantity,max));const tray=doc.createElement("div");tray.className="market-checkout";const title=doc.createElement("strong");title.textContent=itemName(item);const detail=doc.createElement("div");detail.className="market-checkout-item";detail.append(artFor(item),title);tray.append(detail);
    const step=doc.createElement("div");step.className="market-step";const n=doc.createElement("strong");n.textContent=String(quantity);const minus=button("−",()=>{quantity--;render();},locked||quantity<=1),plus=button("+",()=>{quantity++;render();},locked||quantity>=max);minus.setAttribute("aria-label","Decrease quantity");plus.setAttribute("aria-label","Increase quantity");step.append(minus,n,plus);tray.append(step);
    tray.append(button(left===null?"Refresh allowance":left===0?"Daily limit reached":(buying?"Buy for ":"Sell for ")+price*quantity+" Coin",()=>void submit({action:buying?"BuySupply":"SellProduce",args:[item,quantity],...(v013?{expectedPrice:price}:{})}),locked||quantity<1||quantity>max));heading.insertBefore(tray,grid);
    if(!max&&left!==0)line(tray,left===null?"Refresh to check your limit.":buying?"Not enough Coin or bag space.":"No stock.");
   }
   return;
  }
  if(marketView==="orders"&&d.daily){
   const daily=d.daily;
   const request=section("Daily request");
   line(request,"Sell 1 "+itemName(daily.item)+" · "+daily.price+" Coin");
   request.append(button(daily.registered?"Completed":"Complete daily request",()=>void submit({action:"CompleteDaily",args:[daily.day,daily.item]}),locked||!daily.eligible));
   if(d.previousDaily?.claimed===false)request.append(button("Claim daily reward",()=>void submit({action:"ClaimDaily",args:[daily.day-1]}),locked));
  }
  const kind=marketView,sec=doc.createElement("section");sec.className="market-board";body.append(sec);
  mountTradeBoard({doc,container:sec,kind,data:d,inv,account:s.scope.account,locked,ui:boardUI[kind],redraw:render,submit:command=>void submit(command),latest:()=>void task(()=>session.refresh()),older:()=>void task(()=>kind==="orders"?session.refresh(d.nextOrder):session.olderBarters())});
 }
 return {renderMarket,confirmed:command=>resetConfirmedBoard(boardUI,command),setQuestView(id){if(getSelected()?.id==="quests"&&["orders","barter"].includes(id)){marketView=id;render();}},reset(station){marketView=station?.id==="quests"?"orders":"buy";marketItem=null;quantity=1;category=station?.marketHall?"all":"seeds";}};
}
