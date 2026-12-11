import {WORLD_V015_REALM} from "./onboarding-v015.mjs";
import {createRpc,validAddress,WORLD_V013_REALM} from "./gno-rpc.mjs";
import {parseCharacter,parseStarter,validUsername} from "./character-v012.mjs";
import {parseInventory} from "./economy-contract.mjs";
const alphabet="qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const generators=[0x3b6a57b2,0x26508e6d,0x1ea119fa,0x3d4233dd,0x2a1462b3];
export function parseUsernameOwner(raw){
 const matches=String(raw).match(/(?<![a-z0-9])g1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{38}(?![a-z0-9])/g)||[];
 if(matches.length!==1)throw Error("Player not found or username lookup unavailable.");
 const owner=matches[0];let chk=1;
 for(const v of [3,0,7,...[...owner.slice(2)].map(c=>alphabet.indexOf(c))]){
  const top=chk>>>25;chk=((chk&0x1ffffff)<<5)^v;
  for(let i=0;i<5;i++)if((top>>>i)&1)chk^=generators[i];
 }
 if(chk!==1)throw Error("Invalid player address checksum.");
 return owner;
}
export async function resolveServicePlayer(scope,search,role,rpc=createRpc()){
 if(![WORLD_V013_REALM,WORLD_V015_REALM].includes(scope?.realm)||!validAddress(scope.account)||!["Chef","Craftsman"].includes(role))throw Error("Player services require V0.1.3.");
 const name=String(search??"").trim(),byAddress=validAddress(name);
 if(!byAddress&&!validUsername(name))throw Error("Enter a valid username or wallet address.");
 const query=(method,arg)=>rpc.queryRealm(scope.realm,method,arg);
 const owner=byAddress?name:parseUsernameOwner(await query("UsernameOwner",name));
 if(owner===scope.account)throw Error("Choose another player.");
 const [profile,inventory,starter]=await Promise.all([query("CharacterProfile",owner).then(v=>parseCharacter(v,owner)),query("Inventory",owner).then(v=>parseInventory(v,WORLD_V013_REALM)),query("StarterPackState",owner).then(parseStarter)]);
 if(!profile||!inventory.claimed||!byAddress&&profile.username.toLowerCase()!==name.toLowerCase())throw Error("Player identity changed or is unavailable. Search again.");
 if(inventory.role!==role||starter.state!=="CLAIMED"||starter.role!==role)throw Error("This player does not have an active "+role+" business.");
 return {...profile,role};
}
