// Presentation only. The contract adapter validates and signs the original command.
import {formatMicro} from "../chain/market-v012-reader.mjs";
import {marketPayment} from "../chain/market-v01-contract.mjs";
const names={GH_ASSET:"Animal",GH_TOOL:"Tool",GH_PROPERTY:"Property",GH_VEHICLE:"Vehicle",GH_COS:"Cosmetic"};
const human=v=>String(v).replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
const grow=v=>formatMicro(v)+" GROW";
const deadline=v=>new Date(Number(v)*1000).toLocaleString();
export function exchangeReview(command,marketRealm){
 const a=command.args,rows=[],add=(key,value)=>rows.push([key,String(value)]),pay=marketPayment(command,marketRealm);
 let title;
 switch(command.action){
 case "BuyCommodity":title="Buy goods";add("Item",human(a[2]));add("Quantity",a[3]);add("Seller",a[1]);add("Listing",a[0]);add("Expires",deadline(a[5]));break;
 case "BuyNFT":title="Buy NFT";add("Asset",human(a[4].split(",")[0])+" #"+a[3]);add("Collection",names[a[2]]??a[2]);add("Snapshot",a[4]);add("Seller",a[1]);add("Listing",a[0]);add("Expires",deadline(a[6]));break;
 case "ListCommodity":title="List goods for sale";add("Item",human(a[0]));add("Quantity",a[1]);add("Price",grow(a[2]));add("Duration",a[3]+" seconds");break;
 case "ListNFT":title="List NFT for sale";add("Asset",(names[a[0]]??a[0])+" #"+a[1]);add("Price",grow(a[2]));add("Duration",a[3]+" seconds");break;
 case "CreateGrowOrder":title="Post request";add("Item",human(a[0]));add("Quantity",a[1]);add("Reward",grow(a[2]));add("Duration",a[3]+" seconds");add("Craftsman only",a[4]==="true"?"Yes":"No");break;
 case "AcceptGrowOrder":title="Accept request";add("Item",human(a[2]));add("Quantity",a[3]);add("Requester",a[1]);add("Reward",grow(a[4]));add("Expires",deadline(a[5]));add("Craftsman only",a[6]==="true"?"Yes":"No");add("Request",a[0]);break;
 case "BuyGrowCafeMeal":title="Buy meal";add("Meal",human(a[1]));add("Provider",a[0]);add("Dine in",a[2]==="true"?"Yes":"No");add("Expires",deadline(a[4]));break;
 case "BuyGrowRepair":title="Repair tool";add("Tool NFT",a[1]);add("Provider",a[0]);add("Expires",deadline(a[4]));break;
 case "SetGrowCafeMenu":title=a[1]==="0"?"Close meal offer":"Publish meal offer";add("Meal",human(a[0]));add("Price",grow(a[1]));add("Duration",a[2]+" seconds");break;
 case "SetGrowRepairOffer":title=a[0]==="0"?"Close repair offer":"Publish repair offer";add("Price",grow(a[0]));add("Duration",a[1]+" seconds");break;
 case "ConvertCoinV01":title="Convert Coin";add("You spend",a[0]+" Coin");add("You receive",grow(a[1]));break;
 case "FundConversion":title="Fund conversion";break;
 default:title=({CancelCommodity:"Cancel listing",ExpireCommodity:"Close expired listing",CancelNFT:"Cancel NFT listing",ExpireNFT:"Close expired NFT listing",ReleaseGrowOrder:"Release request",DeliverGrowOrder:"Deliver request",CancelGrowOrder:"Cancel and refund request",ExpireGrowOrder:"Expire and refund request"})[command.action]??"Review trade";add("Reference",a[0]);
 }
 if(pay>0n)add("Total payment",grow(pay));
 return {title,rows,exact:[command.action,...a.map((value,i)=>"Argument "+(i+1)+": "+value)].join("\n")};
}
export function exchangeError(error){
 const raw=String(error?.message??error??"");
 if(/WALLET_LOCKED|Adena is locked|Unlock Adena/i.test(raw))return "Unlock Adena, then try again.";
 if(/expired|quote changed/i.test(raw))return "The offer changed or expired. Refresh and review it again.";
 if(/network|timeout|fetch|rpc/i.test(raw))return "Could not reach the network. Check your connection and refresh.";
 if(/reject|denied|cancelled/i.test(raw))return "Approval was not completed. Check Adena before trying again.";
 if(/^(Enter a GROW amount|Select a transferable owned NFT|Only your active profession|Connect Adena|Connect the active wallet|Service not available)/i.test(raw))return raw;
 if(/Invalid GROW price/i.test(raw))return "Enter a valid price in GROW.";
 return "Could not complete this action. Check Adena and refresh before trying again.";
}
