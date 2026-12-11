import {marketArt} from "./market-art.mjs";
import {farmerToolArt} from "../professions/farmer/farmer-tool-art.mjs";
import {professionEquipment} from "../chain/profession-equipment.mjs";
const assetKinds=Object.freeze(["hen","cow","beeColony"]);
const propertyKinds=Object.freeze(["land","Farmer","Rancher","Chef","Craftsman","coopExpansion","barnExpansion","apiaryLand","beehive","fence","starterLand","starterRanch","starterCafe","starterWorkshop","referral_banner","referral_crest"]);
const toolKinds=Object.freeze(["tool",...Object.values(professionEquipment).flatMap(Object.keys)]);
export const nftMarketKinds=Object.freeze({GH_ASSET:assetKinds,GH_TOOL:toolKinds,GH_PROPERTY:propertyKinds,GH_VEHICLE:Object.freeze(["vehicle"])});
const svg=body=>"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 88"><ellipse cx="48" cy="76" rx="31" ry="6" fill="#776a49" opacity=".15"/>'+body+'</svg>');
const hive='<path d="M19 35L48 16L77 35Z" fill="#8b6846"/><rect x="25" y="35" width="46" height="32" rx="3" fill="#d9b478"/><path d="M25 45H71M25 55H71" stroke="#9a7045" stroke-width="3"/><rect x="40" y="58" width="16" height="5" rx="2" fill="#5b4931"/><path d="M34 67v7M62 67v7" stroke="#8b6846" stroke-width="5"/>';
const bee='<ellipse cx="36" cy="33" rx="13" ry="8" fill="#d9e1cf"/><ellipse cx="60" cy="33" rx="13" ry="8" fill="#d9e1cf"/><ellipse cx="48" cy="47" rx="18" ry="13" fill="#dfb34f"/><path d="M39 36V58M49 34V60M59 38V56" stroke="#514435" stroke-width="5"/><circle cx="31" cy="46" r="7" fill="#554736"/>';
export function nftMarketVisual(collection,kind){
 if(!nftMarketKinds[collection]?.includes(kind))return null;
 if(collection==="GH_TOOL")return farmerToolArt(kind)??"./assets/nft/tool.svg";
 if(collection==="GH_ASSET")return kind==="beeColony"?svg(bee):"./assets/nft/"+kind+".svg";
 if(collection==="GH_VEHICLE")return "./assets/nft/vehicle.svg";
 if(kind==="fence")return marketArt("fence");
 if(kind==="beehive")return svg(hive);
 if(kind==="apiaryLand")return svg('<path d="M13 65L47 43L83 64L49 83Z" fill="#809c55"/>'+hive);
 if(["land","starterLand"].includes(kind))return "./assets/nft/land.svg";
 if(kind.startsWith("referral_"))return "./assets/nft/cosmetic.svg";
 return "./assets/nft/facility.svg";
}
