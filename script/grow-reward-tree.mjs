// Offline builder. No signing, RPC, payment, or controller access.
import {createHash} from "node:crypto";
export const DOMAIN="growhaven:grow:reward:v1:gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow";
const POOL=40_000_000_000_000n,LIMIT=500_000_000n,MAX_LEAVES=2**20;
const digest=s=>createHash("sha256").update(s,"utf8").digest("hex");
export function budget(season){if(!Number.isInteger(season)||season<1||season>60)throw Error("Invalid season");return POOL*BigInt(season)/60n-POOL*BigInt(season-1)/60n;}
function validAddress(a){
 if(typeof a!=="string"||!/^g1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{38}$/.test(a))return false;
 const chars="qpzry9x8gf2tvdw0s3jn54khce6mua7l",gen=[0x3b6a57b2,0x26508e6d,0x1ea119fa,0x3d4233dd,0x2a1462b3];let chk=1;
 for(const v of [3,0,7,...Array.from(a.slice(2),c=>chars.indexOf(c))]){const top=chk>>>25;chk=((chk&0x1ffffff)<<5)^v;for(let i=0;i<5;i++)if((top>>>i)&1)chk^=gen[i];}
 return chk===1;
}
function amount(v){if(typeof v!=="string"||!/^[1-9]\d{0,8}$/.test(v))throw Error("Invalid base-unit amount");const n=BigInt(v);if(n>LIMIT)throw Error("Wallet cap exceeded");return n;}
const leaf=(season,player,sum)=>({hash:digest(DOMAIN+"|leaf|"+season+"|"+player+"|"+sum),sum});
const combine=(a,b)=>({hash:digest(DOMAIN+"|node|"+a.hash+"|"+a.sum+"|"+b.hash+"|"+b.sum),sum:a.sum+b.sum});
export function buildRewardTree(season,entries){
 const ceiling=budget(season);
 if(!Array.isArray(entries)||entries.length<1||entries.length>MAX_LEAVES)throw Error("Invalid entry count");
 const rows=entries.map(e=>{if(!validAddress(e?.player))throw Error("Invalid player address");return {player:e.player,sum:amount(e.amount)};}).sort((a,b)=>a.player<b.player?-1:a.player>b.player?1:0);
 let total=0n;
 for(let i=0;i<rows.length;i++){if(i&&rows[i].player===rows[i-1].player)throw Error("Duplicate player");total+=rows[i].sum;if(total>ceiling)throw Error("Season budget exceeded");}
 const layers=[rows.map(r=>leaf(season,r.player,r.sum))];
 while(layers.at(-1).length>1){const src=layers.at(-1),next=[];for(let i=0;i<src.length;i+=2)next.push(i+1<src.length?combine(src[i],src[i+1]):src[i]);layers.push(next);}
 const root=layers.at(-1)[0];
 function proofAt(index){
  if(!Number.isInteger(index)||index<0||index>=rows.length)throw Error("Invalid proof index");
  const row=rows[index],parts=[];let at=index;
  for(const layer of layers.slice(0,-1)){const sibling=at^1;if(sibling<layer.length){const v=layer[sibling];parts.push((sibling<at?"L":"R")+":"+v.sum+":"+v.hash);}at=Math.floor(at/2);}
  return {player:row.player,amount:String(row.sum),proof:parts.join(",")};
 }
 return Object.freeze({season,root:root.hash,total:String(root.sum),count:rows.length,proofAt});
}
