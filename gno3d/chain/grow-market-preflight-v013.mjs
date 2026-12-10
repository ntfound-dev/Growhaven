import {WORLD_V015_REALM,MARKET_V015_REALM} from "./onboarding-v015.mjs";
import {WORLD_V013_REALM,validAddress} from "./gno-rpc.mjs";
import {marketCommand,parseMarketString} from "./market-v01-contract.mjs";
import {v013CoinGoods} from "./coin-catalog-v013.mjs";
import {chefRecipes} from "./production-v012-catalog.mjs";
export function nftQuoteV013(raw,collection,realm=WORLD_V013_REALM){
 const s=parseMarketString(raw);if(s==="unavailable")throw Error("NFT is unavailable, locked, equipped, installed or already listed.");
 const [kind,...nums]=s.split(",");
 const counts={GH_ASSET:[1],GH_TOOL:[2,3],GH_PROPERTY:[1],GH_VEHICLE:[2],...(realm===WORLD_V015_REALM?{GH_COS:[1]}:{})};
 if(!counts[collection]?.includes(nums.length)||!/^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(kind)||nums.some(v=>!/^(0|[1-9]\d{0,9})$/.test(v)||Number(v)>1000000000))throw Error("Invalid World NFT snapshot");
 if(collection==="GH_PROPERTY"&&["starterLand","starterRanch","starterCafe","starterWorkshop","referral_banner","referral_crest"].includes(kind))throw Error("Non-transferable property");
 if(collection==="GH_COS"&&kind==="founderBadge")throw Error("Non-transferable cosmetic");
 return s;
}
export async function preflightGrowV013(rpc,account,command,realm=WORLD_V013_REALM){
 if(!validAddress(account)||![WORLD_V013_REALM,WORLD_V015_REALM].includes(realm))throw Error("Invalid market account");
 const c=marketCommand(command,realm===WORLD_V015_REALM?MARKET_V015_REALM:undefined),a=c.args,q=(method,arg)=>rpc.queryRealm(realm,method,arg);
 const requireTrue=async(method,arg,message)=>{if(String(await q(method,arg)).trim()!=="(true bool)")throw Error(message);};
 const goods=item=>{if(!v013CoinGoods.includes(item))throw Error("This item is not offered as V013 fungible stock.");};
 switch(c.action){
 case "ListCommodity":goods(a[0]);await requireTrue("GrowCommodityAvailable",[account,a[0],Number(a[1])],"Available stock is insufficient.");break;
 case "BuyCommodity":goods(a[2]);await requireTrue("GrowCommodityAvailable",[a[1],a[2],Number(a[3])],"Seller stock changed; listing is no longer available.");break;
 case "ListNFT":nftQuoteV013(await q("GrowNFTQuote",[account,a[0],Number(a[1])]),a[0],realm);break;
 case "BuyNFT":if(nftQuoteV013(await q("GrowNFTQuote",[a[1],a[2],Number(a[3])]),a[2],realm)!==a[4])throw Error("NFT condition or ownership changed. Refresh the listing.");break;
 case "CreateGrowOrder":goods(a[0]);await requireTrue("GrowOrderTermsValid",[a[0],Number(a[1]),a[4]==="true"],"Request terms are not supported.");break;
 case "AcceptGrowOrder":goods(a[2]);await requireTrue("GrowOrderSellerEligible",[account,a[6]==="true"],"Your profession cannot accept this request.");break;
 case "SetGrowCafeMenu":case "BuyGrowCafeMeal":{
  const item=c.action==="SetGrowCafeMenu"?a[0]:a[1],provider=c.action==="SetGrowCafeMenu"?account:a[0];if(!Object.hasOwn(chefRecipes,item))throw Error("Unknown café meal.");
  if(c.action==="BuyGrowCafeMeal"||a[1]!=="0")await requireTrue("GrowCafeEligible",[provider,item],"Café offer is unavailable.");break;
 }
 case "SetGrowRepairOffer":if(a[0]!=="0")await requireTrue("GrowRepairEligible",account,"Repair provider is unavailable.");break;
 case "BuyGrowRepair":await requireTrue("GrowRepairEligible",a[0],"Repair provider is unavailable.");break;
 }
 return c;
}
