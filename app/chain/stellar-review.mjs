import {stellarServices} from "./stellar-services.mjs";
import {repairOffer,ingredientView} from './stellar-equipment-view.mjs';
import {marketCreation,tradeKind,reviewTrade,npcOffer,cafeOffer} from './stellar-market-preflight.mjs';
export async function reviewStellarAction(api,player,label,operation,args){
  if(operation==="transfer"){
    const [to,id]=args,owner=api.account();
    const asset=await api.read("asset",[id]),holder=await api.read("owner_of",[id]),listing=await api.read("nft_listing",[id]);
    if(!asset?.transferable||owner!==holder||owner===to||Number(listing?.price??0)>0||BigInt(listing?.grow_price??0)>0n||api.account()!==owner)throw Error("NFT transfer unavailable");
    label="Transfer "+asset.kind+" NFT #"+id+" to "+to+" without payment";
  }
  if(operation==="complete_daily"||operation==="claim_daily"){
    const services=stellarServices(api,api.account()),request=await services.daily(player);
    if(!request)throw Error("Daily request unavailable");
    if(operation==="complete_daily"){
     if(!request.eligible||BigInt(request.day)!==args[0]||request.item!==args[1])throw Error("Daily request changed");
     label="Sell 1 "+request.item+" for "+request.price+" Coin and register daily quest";
    }else if(args[0]>=BigInt(request.day)||(await services.entry(args[0]))?.claimed!==false)throw Error("Reward unavailable");
  }
  if(operation==='npc_buy' ||operation==='npc_sell'){
    const offer=npcOffer(operation,args[0],args[1],await api.read('npc_quote',[args[0]]),player);
    if(!offer)throw Error('NPC trade unavailable. Check stock, Coin, warehouse space and quantity.');
    if(args.slice(2).some((v,i)=>String(v)!==String(offer.args[i+2])))throw Error('Offer changed');
    args=offer.args;label=offer.label;
  }
  if(['cafe_buy','cafe_dine'].includes(operation)){
    const chef=await api.read('player',[args[0]]),offer=cafeOffer(operation,args[0],args[1],chef,api.account(),player);
    if(!offer)throw Error('Meal unavailable. Check the chef’s open menu, stock and your Coin.');
    if(args.slice(2).some((v,i)=>String(v)!==String(offer.args[i+2])))throw Error('Offer changed');
    args=offer.args;label=offer.label;
  }
  if(operation==='buy_repair'){
    const offer=repairOffer(await api.read('repair_quote',args.slice(0,2)),args[0],args[1],player);
    if(!offer||!offer.affordable)throw Error('No affordable repair offer. Check your equipment and the Craftsman’s service.');
    if(args.slice(2).some((v,i)=>String(v)!==String(offer.args[i+2])))throw Error('Offer changed');
    args=offer.args;label='Repair NFT #'+args[1]+' · '+offer.price+' Coin · '+offer.uses+' → '+offer.restored+' uses';
  }
  if(['start_job','craft_equipment'].includes(operation)){
    const terms=ingredientView(await api.read(operation==='craft_equipment'?'equipment_recipe':'recipe_terms',[args[1]]),player);
    if(!terms||!terms.available)throw Error('Recipe unavailable or ingredients missing. Check your warehouse.');
    label+=' · '+args[1]+' · '+terms.items.map(x=>x.quantity+' '+x.item).join(', ');
  }
  if(['create_order','create_barter','list_nft'].includes(operation)){
    const terms=marketCreation(operation,args,player);
    if(!terms)throw Error('Trade unavailable: check stock, Coin, capacity, quantity and duration.');
    label=terms;
    if(operation==='list_nft'){
      const asset=await api.read('asset',[args[0]]),owner=await api.read('owner_of',[args[0]]),listing=await api.read('nft_listing',[args[0]]);
      if(!asset?.transferable||owner!==api.account()||Number(listing?.price??0)>0||BigInt(listing?.grow_price??0)>0n)throw Error('Only your transferable, unlisted NFT can be listed.');
      label+=' · '+asset.kind;
    }
  }
  const kind=tradeKind(operation);
  if(kind){
    const id=args[0];let record;
    if(kind==='nft'){const asset=await api.read('asset',[id]),owner=await api.read('owner_of',[id]),listing=await api.read('nft_listing',[id]);if(listing)record={...listing,id,asset,owner};}
    else record=await api.read(kind,[id]);
    const offer=reviewTrade(operation,args,record,api.account(),player,Date.now()/1000);
    if(!offer)throw Error('Trade changed or is unavailable. Check the latest listing before trying again.');
    args=offer.args;label=offer.label;
  }
 return {args,label};
}
