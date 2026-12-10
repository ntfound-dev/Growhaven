import {WORLD_V015_REALM,parseCosmeticPortfolio} from "./onboarding-v015.mjs";
import {decodeCandidateString} from "./reader-v015.mjs";
import {professionEquipment,parseProfessionEquipment,parseProfessionalEquipmentState,mergeProfessionalEquipment} from "./profession-equipment.mjs";
import {createRpc,WORLD_FULL_REALM,GNO_CHAIN_ID,validAddress,WORLD_V012_REALM,WORLD_V013_REALM,isStarterWorldRealm} from "./gno-rpc.mjs";
// Exact World Full source and deployment receipt independently verified 2026-12-05.
// Public player signing remains an acceptance gate; the explicit Full tools route is early access.
export const WORLD_FULL_NFT_LIVE=true;
const kinds=["land","Farmer","Rancher","Chef","Craftsman"];
const cosmetics=["default","harvest_badge","garden_theme","farm_banner","festival_decor"];
const methods=["AssetPortfolio","EquippedTool","PropertyPortfolio","VehicleState","CosmeticState"];
function typed(raw){const m=/^\("([^"\\]*)" string\)$/.exec(raw.trim());if(!m)throw Error("Malformed NFT state");return m[1];}
function num(v,min=0,max=1000000000){if(!/^(0|[1-9]\d*)$/.test(v))throw Error("Invalid NFT integer");const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)throw Error("Invalid NFT integer");return n;}
function v1(s){const p=s.split("|");if(p.shift()!=="v1")throw Error("Invalid NFT schema");return p;}
function listing(n,p,d){const nonce=num(n),price=num(p,0,100000),deadline=num(d,0,Number.MAX_SAFE_INTEGER);if((price===0)!==(deadline===0)||price>0&&nonce===0)throw Error("Invalid listing");return {nonce,price,deadline};}
export function parseNftPortfolio(values,{realm=WORLD_FULL_REALM}={}){
 const v013=realm===WORLD_V013_REALM||realm===WORLD_V015_REALM,v012=v013||isStarterWorldRealm(realm);
 if(!Array.isArray(values)||values.length!==5)throw Error("Incomplete NFT state");
 const [a,t,p,v,c]=values.map(typed);
 if([a,t,p,v,c].every(x=>x==="unclaimed"))return {claimed:false,assets:[]};
 if([a,t,p,v,c].some(x=>x==="unclaimed"))throw Error("Inconsistent farm reads; refresh");
 const assets=[],seen=new Set();
 function add(collection,id,label,extra={}){const key=collection+":"+id;if(seen.has(key))throw Error("Duplicate NFT");seen.add(key);assets.push({collection,id,label,...extra});}
 const animals=v1(a);if(animals.length>(v013?72:6))throw Error("Animal capacity");
 for(const row of animals){const x=row.split(",");if(x.length!==6||!(v013?["hen","cow","beeColony"]:["hen","cow"]).includes(x[1]))throw Error("Invalid animal");const id=num(x[0],1);add("GH_ASSET",id,x[1]+" #"+id,{kind:x[1],ready:num(x[2],0,Number.MAX_SAFE_INTEGER),...listing(x[3],x[4],x[5])});}
 if(t!=="none"){const x=v1(t);if(x.length!==3||num(x[2])!==10)throw Error("Invalid tool");const id=num(x[0],1),uses=num(x[1],1,10);add("GH_TOOL",id,"Tool #"+id+" · "+uses+"/10",{uses});}
 const rights=v1(p),slots=new Set();if(rights.length>(v013?96:v012?64:18))throw Error("Property capacity");
 for(const row of rights){const x=row.split(",");if(v012&&x.length===3&&["starterLand","starterRanch","starterCafe","starterWorkshop"].includes(x[1])&&x[2]==="0"){add("GH_PROPERTY",num(x[0],1),x[1]+" #"+x[0],{kind:x[1],slot:0,transferable:false});continue;}if(v013&&x.length===3){
   const [idRaw,kind,slotRaw]=x;
   if(kind==="fence"){const n=num(slotRaw,0,12);if(n&&slots.has("fence:"+n))throw Error("Duplicate installed fence");if(n)slots.add("fence:"+n);add("GH_PROPERTY",num(idRaw,1),"Fence #"+idRaw,{kind,slot:n?n-1:null,installed:n>0,...(n?{transferable:false}:{})});continue;}
   if(["referral_banner","referral_crest"].includes(kind)){if(slotRaw!=="0"||slots.has(kind))throw Error("Invalid referral cosmetic");slots.add(kind);add("GH_PROPERTY",num(idRaw,1),kind+" #"+idRaw,{kind,slot:0,transferable:false});continue;}
   if(["coopExpansion","barnExpansion","apiaryLand","beehive"].includes(kind)){const slot=kind==="beehive"?num(slotRaw,0,23):num(slotRaw,2,4),key=kind+":"+slot;if(slots.has(key))throw Error("Duplicate property slot");slots.add(key);add("GH_PROPERTY",num(idRaw,1),kind+" #"+idRaw,{kind,slot});continue;}
  }
  if(x.length!==3||!kinds.includes(x[1]))throw Error("Invalid property");const id=num(x[0],1),slot=num(x[2],x[1]==="land"?(v013?1:6):3,x[1]==="land"?(v012?23:11):5),key=x[1]+":"+slot;if(slots.has(key))throw Error("Duplicate property slot");slots.add(key);add("GH_PROPERTY",id,x[1]+" expansion #"+id,{kind:x[1],slot});}
 if(v!=="none"){const x=v1(v);if(x.length!==6)throw Error("Invalid vehicle");const id=num(x[0],1),uses=num(x[1],1,10);add("GH_VEHICLE",id,"Farm cart #"+id+" · "+uses+"/10",{uses,...listing(x[2],x[3],x[4]),ready:num(x[5],0,Number.MAX_SAFE_INTEGER)});}
 const allowedCosmetics=v013?[...cosmetics,"referral_banner","referral_crest","referral_weekly_badge"]:cosmetics;
 const [active,...owned]=v1(c);if(!allowedCosmetics.includes(active)||!owned.includes("default")||!owned.includes(active)||owned.some(x=>!allowedCosmetics.includes(x))||new Set(owned).size!==owned.length)throw Error("Invalid cosmetics");
 return {claimed:true,assets,cosmetics:{active,owned}};
}
export async function readNftPortfolio(account,{rpc=createRpc(),enabled=WORLD_FULL_NFT_LIVE,realm=WORLD_FULL_REALM}={}){
 if(!enabled||!(realm===WORLD_FULL_REALM||realm===WORLD_V015_REALM||isStarterWorldRealm(realm)))throw Error("World NFT deployment not verified");
 if(!validAddress(account))throw Error("Invalid Onyx address");
 const net=await rpc.status();if(net.chainId!==GNO_CHAIN_ID||!Number.isSafeInteger(net.height)||net.height<1)throw Error("Wrong network");
 const values=await Promise.all(methods.map(method=>rpc.queryRealm(realm,method,account)));
 const portfolio=parseNftPortfolio(values,{realm});
 if((realm===WORLD_V013_REALM||realm===WORLD_V015_REALM)&&portfolio.claimed){
  const roles=Object.keys(professionEquipment);
  const [state,...rows]=await Promise.all([rpc.queryRealm(realm,"ProfessionalEquipmentState",account),...roles.map(role=>rpc.queryRealm(realm,({Farmer:"Farm",Rancher:"Ranch",Chef:"Chef",Craftsman:"Craftsman"})[role]+"EquipmentState",account))]);
  const equipment=mergeProfessionalEquipment(rows.flatMap((raw,i)=>parseProfessionEquipment(raw,roles[i])),parseProfessionalEquipmentState(state));
  const ids=new Set(portfolio.assets.filter(a=>a.collection==="GH_TOOL").map(a=>a.id));
  for(const tool of equipment){if(ids.has(tool.id))throw Error("Duplicate tool NFT");ids.add(tool.id);portfolio.assets.push({collection:"GH_TOOL",id:tool.id,label:tool.kind+" #"+tool.id,...tool,...(tool.equipped||tool.listed?{transferable:false}:{})});}
 }
 if(realm===WORLD_V015_REALM&&portfolio.claimed){
  const wardrobe=parseCosmeticPortfolio(decodeCandidateString(await rpc.queryRealm(realm,"CosmeticPortfolio",account)));
  if(!wardrobe.created)throw Error("Missing V015 character identity");
  for(const item of wardrobe.items)portfolio.assets.push({collection:"GH_COS",id:item.id,kind:item.kind,label:item.kind+" #"+item.id,equipped:item.equipped,transferable:!item.equipped&&item.kind!=="founderBadge"});
 }
 return {...portfolio,height:net.height};
}
