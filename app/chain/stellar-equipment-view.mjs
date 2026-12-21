import {warehouseView} from './stellar-estate-view.mjs';
// Display-only projections. Fresh quote and transaction simulation remain authoritative.
const uint=n=>Number.isSafeInteger(n)&&n>=0&&n<=4294967295;
export function ownedTools(player){
 return warehouseView(player).tools.filter(t=>uint(t.id)&&t.id>0).map(t=>({value:t.id,label:t.kind+' · NFT #'+t.id+' · '+t.uses+' uses'}));
}
export function repairOffer(quote,maker,id,player){
 if(!quote||quote.maker!==maker||quote.id!==id||!ownedTools(player).some(t=>t.value===id)||
 ![quote.price,quote.nonce,quote.uses,quote.max].every(uint)||quote.price===0||quote.price>100||quote.uses>=quote.max)return null;
 return {args:[maker,id,quote.price,quote.nonce,quote.uses],price:quote.price,uses:quote.uses,restored:Math.min(quote.uses+10,quote.max),affordable:player.coin>=quote.price};
}
export function ingredientView(recipe,player){
 if(!recipe||!Array.isArray(recipe.inputs)||!recipe.inputs.length||recipe.inputs.length>32)return null;
 const needs=new Map();
 for(const good of recipe.inputs){
  if(typeof good?.item!=='string'||!uint(good.quantity)||good.quantity===0)return null;
  const n=(needs.get(good.item)??0)+good.quantity;if(!uint(n))return null;needs.set(good.item,n);
 }
 const seconds=Number(recipe.seconds);if(!Number.isSafeInteger(seconds)||seconds<=0)return null;
 const items=Array.from(needs,([item,quantity])=>({item,quantity,owned:player?.inventory?.[item]??0}));
 return {seconds,items,available:items.every(x=>x.owned>=x.quantity)};
}
