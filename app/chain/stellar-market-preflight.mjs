import {warehouseView} from './stellar-estate-view.mjs';
import {tradeActions,tradeSummary} from './stellar-trade-view.mjs';
// Mirror the deployed commodity allowlist plus the Chef/Craftsman recipe catalog.
// World remains authoritative; fence and arbitrary symbols are not commodities.
export const commodities=Object.freeze([...new Set(('wheat corn vegetables eggs milk fertilizer wood breakfast bread soup parts furniture stone ironOre leather plank ironIngot cloth leatherStrap poultryFeed cattleFeed water animalMedicine pesticide cropMedicine henManure cowManure straw hay sugarSyrup honey beeswax tomato cabbage carrot lettuce bellPepper pumpkin herbal coffee grass flower fiber pancake omelette tomatoSoup cabbageRolls carrotSoup gardenSalad stuffedPepper pumpkinPie cornSoup pizza sandwich mineralWater freshMilk carrotJuice tomatoJuice vegetableSmoothie pumpkinMilkshake cornMilk herbalTea coffeeDrink honeyDrink henTrough cowTrough cafeTable').split(' '))]);
const workshopItems=new Set('parts furniture plank ironIngot cloth leatherStrap henTrough cowTrough cafeTable'.split(' '));
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const duration=n=>typeof n==='bigint'&&n>=60n&&n<=604800n;
export function marketCreation(operation,args,player){
 if(!player)return null;
 const w=warehouseView(player);
 if(operation==='create_order'){
  const [item,qty,reward,ttl,workshop]=args;
  if(!commodities.includes(item)||!integer(qty,1,100)||!integer(reward,1,100000)||!duration(ttl)||typeof workshop!=='boolean'||(workshop&&(!workshopItems.has(item)||qty>3))||player.coin<reward||w.available<qty||(player.open_orders??0)>=10)return null;
  return 'Request '+qty+' '+item+' · lock '+reward+' Coin and reserve '+qty+' warehouse spaces · '+ttl+'s';
 }
 if(operation==='create_barter'){
  const [give,want,giveQty,wantQty,ttl]=args;
  if(!commodities.includes(give)||!commodities.includes(want)||give===want||!integer(giveQty,1,100)||!integer(wantQty,1,100)||!duration(ttl)||(w.stock[give]??0)<giveQty||(player.open_barters??0)>=10)return null;
  return 'Offer '+giveQty+' '+give+' in escrow for '+wantQty+' '+want+' · '+ttl+'s';
 }
 if(operation==='list_nft'){
  const [id,price,ttl]=args;
  if(!integer(id,1,4294967295)||!integer(price,1,100000)||!duration(ttl))return null;
  return 'List NFT #'+id+' for '+price+' Coin · '+ttl+'s';
 }
 return null;
}
export const tradeKind=operation=>/^(accept|deliver|release|cancel|expire)_order$/.test(operation)?'order':/^(accept|cancel|expire)_barter$/.test(operation)?'barter':/^(buy|cancel|expire)_nft$/.test(operation)?'nft':null;
export function reviewTrade(operation,args,record,actor,player,now){
 const kind=tradeKind(operation);
 if(!kind||!record||!integer(args[0],1,4294967295)||record.id!==args[0])return null;
 if(kind==='nft'&&(!record.asset?.transferable||!record.owner||record.seller!==record.owner||!integer(record.price,1,100000)||!integer(record.nonce,1,4294967295)))return null;
 const action=tradeActions(kind,record,actor,player,now).find(a=>a.op===operation&&!a.disabled);
 if(!action)return null;
 // An inspected NFT offer must not silently change nonce or price.
 if(kind==='nft'&&args.length!==1&&(args.length!==action.args.length||args.some((x,i)=>x!==action.args[i])))return null;
 return {args:action.args,label:action.label+' · #'+record.id+' · '+tradeSummary(kind,record).filter(Boolean).join(' · ')};
}
