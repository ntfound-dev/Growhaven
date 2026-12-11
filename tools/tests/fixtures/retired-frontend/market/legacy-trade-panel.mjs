import {goods,fullGoods,fullSupplies,barterAction} from "../../../../../app/chain/economy-contract.mjs";
import {stationCommands,labels} from "../../../../../app/market/station-commands.mjs";

export function renderLegacyTradePanel({doc,selected,full,section,form,line,button,d,inv,s,submit,locked,task,session}){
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
}
