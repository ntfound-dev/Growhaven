// Display and preflight only: the contract still enforces every escrow transition.
export function tradeActions(kind,record,actor,player,now){
 if(!record||!actor||!player)return [];
 const live=Number(record.deadline)>now,status=record.status?.[0],id=record.id,own=record.buyer===actor,assigned=record.seller?.[0]==='Assigned'&&record.seller[1]===actor;
 const role=player.role?.[1]?.[0],stock=player.inventory??{};
 if(kind==='order'){
  if(!live)return ['Open','Accepted'].includes(status)?[{op:'expire_order',label:'Release expired escrow',args:[id]}]:[];
  if(status==='Open')return own?[{op:'cancel_order',label:'Cancel and refund',args:[id]}]:(!record.workshop||role==='Craftsman')&&player.accepted_orders<3?[{op:'accept_order',label:'Accept request',args:[id]}]:[];
  if(status==='Accepted'&&assigned)return [{op:'deliver_order',label:'Deliver goods',args:[id],disabled:(stock[record.item]??0)<record.quantity},{op:'release_order',label:'Release request',args:[id]}];
 }
 if(kind==='barter'&&status==='Open'){
  if(!live)return [{op:'expire_barter',label:'Release expired goods',args:[id]}];
  return record.maker===actor?[{op:'cancel_barter',label:'Cancel barter',args:[id]}]:[{op:'accept_barter',label:'Exchange goods',args:[id],disabled:(stock[record.want]??0)<record.want_qty}];
 }
 if(kind==='nft'&&record.price>0){
  if(!live)return [{op:'expire_nft',label:'Close expired listing',args:[id,record.nonce]}];
  return record.seller===actor?[{op:'cancel_nft',label:'Cancel listing',args:[id,record.nonce]}]:[{op:'buy_nft',label:'Buy NFT · '+record.price+' Coin',args:[id,record.nonce,record.price],disabled:player.coin<record.price}];
 }
 return [];
}
export function tradeSummary(kind,r){
 if(kind==='order')return [r.quantity+' '+r.item+' requested',r.reward+' Coin reward',r.status?.[0],r.workshop?'Craftsman only':'All professions'];
 if(kind==='barter')return [r.give_qty+' '+r.give+' offered',r.want_qty+' '+r.want+' requested',r.status?.[0]];
 return [r.asset?.kind??'NFT',r.price>0?r.price+' Coin':'No active Coin listing',r.asset?r.asset.transferable?'Transferable class':'Non-transferable':'Ownership not inspected'];
}
