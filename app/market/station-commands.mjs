import {orderAction} from "../chain/economy-contract.mjs";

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
export const labels={AcceptOrder:"Accept",DeliverOrder:"Deliver",CancelOrder:"Cancel & refund",ExpireOrder:"Expire & refund",FeedHen:"Feed hen",CollectHen:"Collect eggs",TransferAsset:"Transfer idle hen",BuyHen:"Buy hen · 12 Coin"};
