// Visiting another player's estate is a read-only view. The active wallet
// remains the visitor; the host never becomes a transaction caller.
import {createRpc,validAddress,GNO_CHAIN_ID} from "./gno-rpc.mjs";
import {WORLD_V015_REALM,parseProfessionStart} from "./onboarding-v015.mjs";
import {decodeCandidateString} from "./reader-v015.mjs";
import {parseUsernameOwner} from "./player-directory-v013.mjs";
import {parseCharacter,validUsername} from "./character-v012.mjs";
const roles=new Set(["Farmer","Rancher","Chef","Craftsman"]);
export function estateAccessV015({account,owner,profession,role,allowVisits}={}){
 if(!validAddress(account)||!validAddress(owner)||!roles.has(role))return "closed";
 if(account===owner)return profession?.state==="CLAIMED"&&profession.claimed===true&&profession.role===role?"owner":"closed";
 return allowVisits===true?"visitor":"closed";
}
export async function readEstateVisitV015({account,owner,rpc=createRpc()}={}){
 if(!validAddress(account)||!validAddress(owner)||account===owner)throw Error("Choose another player");
 const network=await rpc.status();
 if(network.chainId!==GNO_CHAIN_ID||!Number.isSafeInteger(network.height)||network.height<1)throw Error("Invalid visit network");
 const query=(method)=>rpc.queryRealm(WORLD_V015_REALM,method,owner);
 if(String(await query("CanVisit")).trim()!=="(true bool)")throw Error("This estate is closed to visitors");
 const [character,profession]=await Promise.all([query("CharacterProfile").then(raw=>parseCharacter(raw,owner)),query("ProfessionStartState").then(decodeCandidateString).then(parseProfessionStart)]);
 if(!character||profession.state!=="CLAIMED"||!profession.claimed)throw Error("Estate is not ready");
 // Recheck permission after loading public information. No balance, bag,
 // signing adapter or host account is assigned to the visitor's wallet.
 if(String(await query("CanVisit")).trim()!=="(true bool)")throw Error("This estate is closed to visitors");
 return Object.freeze({realm:WORLD_V015_REALM,visitor:account,owner,username:character.username,role:profession.role,access:"visitor",canProduce:false,height:network.height});
}

export async function findEstateVisitV015({account,search,rpc=createRpc()}={}){
 if(!validAddress(account))throw Error("Connect your own wallet first");
 const name=String(search??"").trim();
 if(!validAddress(name)&&!validUsername(name))throw Error("Enter a player username or wallet address");
 const owner=validAddress(name)?name:parseUsernameOwner(await rpc.queryRealm(WORLD_V015_REALM,"UsernameOwner",name));
 const view=await readEstateVisitV015({account,owner,rpc});
 if(!validAddress(name)&&view.username.toLowerCase()!==name.toLowerCase())throw Error("Player identity changed; search again");
 return view;
}
