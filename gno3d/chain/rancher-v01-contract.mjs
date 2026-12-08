// Candidate unsigned V0.1 gameplay calls. No live grant, signing or broadcast.
// Only an explicitly supplied new Growhaven realm may be used.
import {validAddress,validRealm,WORLD_FULL_REALM,WORLD_REALM} from "./gno-rpc.mjs";
const ids=new Set(["EnableLivestockCare","WaterLivestock","CleanLivestock","TreatLivestock","CollectHen","CollectCow","CollectAnimalManure","WaterBeeColony","SupplementBeeColony","CleanHive","SmokeHive","TreatColony","FeedBeeColony","CollectHoney","CollectBeeswax"]);
const noArgs=new Set(["GatherKitchenWater","CollectCompost","CollectRanchFeed"]);
const feed=new Set(["corn","wheat","grass","straw","hay","poultryFeed","cattleFeed"]);
const recipes=new Set(["hay","poultryFeed","cattleFeed"]);
const integer=(n,min,max)=>{if(typeof n==="string"&&/^\d+$/.test(n))n=Number(n);if(!Number.isSafeInteger(n)||n<min||n>max)throw Error("Invalid Rancher integer");return n;};
export const rancherV01ActionAllowed=action=>ids.has(action)||noArgs.has(action)||["FeedLivestock","FillLivestockWater","FillApiaryWater","CollectManure","StartCompost","StartRanchFeed"].includes(action);
export function rancherV01Call(account,realm,command){
 if(!validAddress(account)||!validRealm(realm)||realm===WORLD_REALM||realm===WORLD_FULL_REALM||!realm.startsWith(WORLD_FULL_REALM.slice(0,WORLD_FULL_REALM.lastIndexOf("/")+1)))throw Error("Explicit new Growhaven realm required");
 const {action,args}=command??{};
 if(!rancherV01ActionAllowed(action)||!Array.isArray(args))throw Error("Manual approval required");
 let values;
 if(ids.has(action)){if(args.length!==1)throw Error("Invalid NFT ID");values=[integer(args[0],1,1000000000)];}
 else if(noArgs.has(action)){if(args.length)throw Error("Unexpected arguments");values=[];}
 else if(action==="FeedLivestock"){if(args.length!==2||!feed.has(args[1]))throw Error("Invalid livestock feed");values=[integer(args[0],1,1000000000),args[1]];}
 else if(action==="FillLivestockWater"){if(args.length!==2||!["hen","cow"].includes(args[0]))throw Error("Invalid trough");values=[args[0],integer(args[1],1,18)];}
 else if(action==="FillApiaryWater"){if(args.length!==1)throw Error("Invalid apiary water");values=[integer(args[0],1,12)];}
 else if(action==="CollectManure"){if(args.length!==2||!["henManure","cowManure"].includes(args[0]))throw Error("Invalid manure");values=[args[0],integer(args[1],1,6)];}
 else if(action==="StartCompost"){if(args.length!==2)throw Error("Invalid compost");values=args.map(n=>integer(n,0,6));if(values[0]+values[1]<1||values[0]+values[1]>6)throw Error("Invalid compost batch");}
 else if(action==="StartRanchFeed"){if(args.length!==2||!recipes.has(args[0]))throw Error("Invalid feed recipe");values=[args[0],integer(args[1],1,3)];}
 else throw Error("Manual approval required");
 return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args:values.map(String)}}]};
}
