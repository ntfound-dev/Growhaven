import {fullGoods,coinGoodsFor,orderAction,barterAction} from "../chain/economy-contract.mjs";
import {marketArt} from "../market/market-art.mjs";
import {WORLD_V013_REALM} from "../chain/gno-rpc.mjs";
import {workshopOrderItems} from "../chain/estate-services-v013.mjs";

export const durations=Object.freeze([[3600,"1h"],[21600,"6h"],[86400,"1 day"],[259200,"3 days"],[604800,"7 days"]]);
export const nameOf=item=>item.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,s=>s.toUpperCase());
const owned=(inv,item)=>Number.isSafeInteger(inv[item])?Math.max(0,inv[item]):0;
export function newTradeDraft(kind,inv,realm){
 const goods=realm===WORLD_V013_REALM?coinGoodsFor(realm):fullGoods;
 const give=goods.find(i=>owned(inv,i)>0)??"wheat";
 return {item:"wheat",give,want:goods.find(i=>i!==give),quantity:1,giveQty:1,wantQty:1,reward:Math.max(1,Math.min(5,inv.coins??0)),ttl:3600};
}
export function draftCommand(kind,d,inv,business,realm){
 const tradeGoods=realm===WORLD_V013_REALM?coinGoodsFor(realm):fullGoods;
 const validQty=n=>Number.isInteger(n)&&n>=1&&n<=100;
 if(!inv?.claimed)return {error:"Claim your farm first."};
 if(!durations.some(([n])=>n===d.ttl))return {error:"Choose an expiry."};
 if(kind==="orders"){
  const custom=d.workshop===true;if(custom&&realm!==WORLD_V013_REALM)return {error:"Workshop requests require V0.1.3."};
  if(!(custom?workshopOrderItems:tradeGoods).includes(d.item)||!validQty(d.quantity)||custom&&d.quantity>3||!Number.isInteger(d.reward)||d.reward<1||d.reward>100000)return {error:"Choose valid request terms."};
  if(d.reward>inv.coins)return {error:"Not enough Coin for the reward."};
  if(business&&d.quantity>business.capacity-business.used)return {error:"Not enough space in your bag."};
  return {command:{action:custom?"CreateWorkshopOrder":"CreateOrder",args:[d.item,d.quantity,d.reward,d.ttl]}};
 }
 if(kind!=="barter"||!tradeGoods.includes(d.give)||!tradeGoods.includes(d.want)||d.give===d.want||!validQty(d.giveQty)||!validQty(d.wantQty))return {error:"Choose two different goods and valid quantities."};
 if(d.giveQty>owned(inv,d.give))return {error:"Not enough goods in your bag."};
 if(business&&business.used-d.giveQty+d.wantQty>business.capacity)return {error:"Not enough bag space when the exchange settles."};
 return {command:{action:"CreateBarter",args:[d.give,d.want,d.giveQty,d.wantQty,d.ttl]}};
}
function remaining(deadline,now){const n=deadline-now;if(n<=0)return "Time expired";if(n<60)return "Under 1 min left";if(n<3600)return Math.floor(n/60)+" min left";if(n<86400)return Math.floor(n/3600)+" h left";return Math.floor(n/86400)+" d "+Math.floor(n%86400/3600)+" h left";}
const labels={AcceptOrder:"Accept request",DeliverOrder:"Deliver goods",CancelOrder:"Cancel & refund",ExpireOrder:"Release escrow",AcceptBarter:"Accept barter",CancelBarter:"Cancel barter",ExpireBarter:"Reclaim goods"};
export function mountTradeBoard({doc,container,kind,data,inv,account,locked,ui,redraw,submit,latest,older}){
 const orders=kind==="orders",d=ui.draft,now=Math.floor(Date.now()/1000),v013=data.realm===WORLD_V013_REALM;
 const node=(tag,cls,txt)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
 const button=(label,fn,disabled=false,cls="")=>{const b=node("button",cls,label);b.type="button";b.disabled=disabled;b.onclick=fn;return b;};
 const art=item=>{const img=node("img","board-art");img.src=marketArt(item);img.alt="";img.width=68;img.height=62;return img;};
 const change=fn=>{fn();redraw();};
 if(ui.compose||!container.closest(".quest-surface")){const head=node("div","board-heading");head.append(node("h3","",ui.compose?(orders?"New request":"New barter"):(orders?"Village requests":"Barter board")));container.append(head);}
 if(!ui.compose){
  const rows=(orders?data.orders:data.barters?.rows)??[];
  const mine=x=>orders?x.buyer===account||x.seller===account:x.maker===account;
  const active=x=>["OPEN","ACCEPTED"].includes(x.status);
  const filters=node("div","board-filters");
  for(const [id,label] of [["active","Open & active"],["mine","My posts"],["all","All"]]){const b=button(label,()=>change(()=>ui.filter=id));b.dataset.boardFilter=id;b.setAttribute("aria-pressed",String(ui.filter===id));filters.append(b);}
  const create=button(orders?"Post request":"Create barter",()=>change(()=>{ui.compose=true;ui.draft=newTradeDraft(kind,inv,data.realm);ui.pick=null;}),locked,"board-primary");
  container.append(filters);
  if(!orders&&data.barterError){container.append(node("p","board-note","The notice board is unavailable. Refresh to try again."));return;}
  const visible=rows.filter(x=>ui.filter==="all"||ui.filter==="mine"&&mine(x)||ui.filter==="active"&&active(x));
  if(!visible.length){const empty=node("div","board-empty"),visual=node("div","board-empty-art");visual.append(art(orders?"coins":"corn"));if(!orders)visual.append(node("span","board-arrow","→"),art("milk"));empty.append(visual,node("strong","",orders?"No requests yet":"No offers yet"),node("p","",rows.length?"Try another filter.":orders?"Offer Coin for goods you need.":"Offer goods from your bag."));container.append(empty,create);}else container.append(create);
  for(const x of visible){
   const card=node("article","board-card");card.dataset.boardId=String(x.id);
   const meta=node("div","board-meta");meta.append(node("span","board-tag",mine(x)?"Your post":"Player "+String(orders?x.buyer:x.maker).slice(-6)),node("span","board-status",x.status.toLowerCase()),node("span","board-time",active(x)?remaining(x.deadline,now):"Closed"));card.append(meta);
   const summary=node("div",orders?"board-request":"board-exchange");
   function itemBlock(item,qty,label){const box=node("div","board-goods");box.append(art(item),node("span","board-qty-badge","×"+qty),node("small","",label),node("strong","",nameOf(item)));box.setAttribute("aria-label",label+" "+qty+" "+nameOf(item));return box;}
   if(orders){const reward=node("div","board-reward");reward.append(art("coins"),node("span","",x.reward+" Coin"));summary.append(itemBlock(x.item,x.quantity,"Deliver"),reward);}
   else {const own=mine(x);summary.append(itemBlock(own?x.give:x.want,own?x.giveQty:x.wantQty,"Give"),node("span","board-arrow","→"),itemBlock(own?x.want:x.give,own?x.wantQty:x.giveQty,"Get"));}
   card.append(summary);
   if(orders&&x.workshop===true)card.append(node("p","board-note","Workshop request · Primary Craftsman only"));
   if(orders&&x.workshop===null)card.append(node("p","board-note","Request type unavailable. Refresh before accepting."));
   const action=orders?orderAction(x,inv,account,now):barterAction(x,inv,account,now);
   if(action)card.append(button(labels[action],()=>submit({action,args:[x.id]}),locked,"board-action"));
   else if(!orders&&x.status==="OPEN"&&!mine(x)&&now<x.deadline)card.append(node("p","board-note","You need "+x.wantQty+" × "+nameOf(x.want)+" in your bag."));
   container.append(card);
  }
  if(visible.length>5){const paging=node("div","board-paging");paging.append(button("Latest",latest,locked),button("Older",older,locked||!(orders?data.nextOrder:data.barters?.next)));container.append(paging);}return;
 }
 container.append(button("← Back to board",()=>change(()=>{ui.compose=false;ui.pick=null;}),locked,"board-back"));
 if(orders&&v013){const types=node("div","board-filters");for(const [custom,label] of [[false,"Goods"],[true,"Workshop order"]]){const b=button(label,()=>change(()=>{d.workshop=custom;d.item=custom?workshopOrderItems[0]:"wheat";d.quantity=1;ui.pick=null;}),locked);b.setAttribute("aria-pressed",String(!!d.workshop===custom));types.append(b);}container.append(types);if(d.workshop)container.append(node("p","board-note","Request 1–3 crafted items. Coin is reserved until delivery or refund. NFT tools and fences are traded separately."));}
 const picker=node("div","board-picker");
 function chooseTile(key,label,qtyKey,max){
  const block=node("div","board-choice");const b=button("",()=>change(()=>ui.pick=ui.pick===key?null:key),locked,"board-choice-item");b.dataset.pickTrade=key;b.setAttribute("aria-expanded",String(ui.pick===key));const text=node("div","");text.append(node("small","",label),node("strong","",nameOf(d[key])),node("span","board-change","Change item ›"));b.append(art(d[key]),text);if(qtyKey)b.append(node("span","board-qty-badge","×"+d[qtyKey]));b.setAttribute("aria-label",label+" "+(qtyKey?d[qtyKey]+" ":"")+nameOf(d[key])+"; change item");block.append(b);
  if(qtyKey)block.append(stepper(qtyKey,"Quantity",max,100));return block;
 }
 function stepper(key,label,max,hardMax){
  const wrap=node("div","board-quantity"),title=node("span","",label),controls=node("div","board-step");
  const min=1,cap=Math.max(1,Math.min(max,hardMax)),value=d[key];
  const dec=button("−",()=>change(()=>d[key]=Math.max(min,d[key]-1)),locked||value<=min),inc=button("+",()=>change(()=>d[key]=Math.min(cap,d[key]+1)),locked||value>=cap);
  dec.setAttribute("aria-label","Decrease "+key);inc.setAttribute("aria-label","Increase "+key);
  const input=node("input","board-number");input.type="number";input.inputMode="numeric";input.min="1";input.max=String(cap);input.step="1";input.value=String(value);input.disabled=locked;input.setAttribute("aria-label",label+" "+key);input.onchange=()=>change(()=>{const n=Number(input.value);d[key]=Number.isFinite(n)?Math.max(1,Math.min(cap,Math.trunc(n))):1;});controls.append(dec,input,inc);wrap.append(title,controls);return wrap;
 }
 if(orders){picker.append(chooseTile("item","I need","quantity",Math.min(d.workshop?3:100,data.business?data.business.capacity-data.business.used:100)));}
 else {picker.classList.add("board-pair");picker.append(chooseTile("give","Give","giveQty",owned(inv,d.give)),node("span","board-arrow","→"),chooseTile("want","Get","wantQty",100));}
 container.append(picker);
 if(ui.pick){
  const key=ui.pick,items=(orders&&d.workshop?workshopOrderItems:v013?coinGoodsFor(data.realm):fullGoods).filter(i=>key!=="give"||owned(inv,i)>0).filter(i=>key==="give"?i!==d.want:key==="want"?i!==d.give:true);
  const sheet=node("div","board-pick-sheet");sheet.append(node("strong","",key==="give"?"Choose from your bag":"Choose goods"));const grid=node("div","board-item-grid");
  for(const item of items){const b=button("",()=>change(()=>{d[key]=item;if(key==="give")d.giveQty=1;ui.pick=null;}),locked,"board-item");b.dataset.tradeItem=item;b.setAttribute("aria-pressed",String(item===d[key]));b.append(art(item),node("strong","",nameOf(item)),node("small","",owned(inv,item)+" in bag"));grid.append(b);}
  if(!items.length)sheet.append(node("p","board-note","No eligible goods in your bag yet."));sheet.append(grid);container.append(sheet);
 }
 if(orders){const reward=node("div","board-reward-panel");reward.append(stepper("reward","Total reward · Coin",inv.coins,100000),node("p","board-note","Your Coin pays the player who delivers your request."));container.append(reward);}
 else container.append(node("p","board-note","Your offered goods are kept safe until the trade is settled."));
 const expiry=node("div","board-expiry");expiry.append(node("strong","","Expires in"));const chips=node("div","board-duration");
 for(const [value,label] of durations){const b=button(label,()=>change(()=>d.ttl=value),locked);b.dataset.tradeTtl=String(value);b.setAttribute("aria-pressed",String(d.ttl===value));chips.append(b);}expiry.append(chips);container.append(expiry);
 const preview=node("div","board-preview");preview.append(node("small","","REVIEW YOUR POST"),node("strong","",orders?d.reward+" Coin · "+d.quantity+" × "+nameOf(d.item):"Give "+d.giveQty+" × "+nameOf(d.give)+" → Get "+d.wantQty+" × "+nameOf(d.want)));
 const checked=draftCommand(kind,d,inv,data.business,data.realm);if(checked.error)preview.append(node("p","board-error",checked.error));const post=button(orders?"Post request":"Post barter",()=>{const fresh=draftCommand(kind,d,inv,data.business,data.realm);if(fresh.command)submit(fresh.command);},locked||!checked.command,"board-primary");post.dataset.tradePost=kind;preview.append(post);container.append(preview);
}
