import {WORLD_V013_REALM,validAddress,createRpc} from "./gno-rpc.mjs";
import {validUsername} from "./character-v012.mjs";
export const rankedCategories=Object.freeze(["Farmer","Rancher","Chef","Craftsman","Community","Wealth","Weekly Earnings","Weekly Referral","All-time Referral"]);
const fail=()=>{throw Error("Invalid ranked leaderboard");};
const typed=raw=>{const m=/^\("([^"\\]*)" string\)$/.exec(String(raw).trim());if(!m)fail();return m[1];};
const uint=s=>{if(!/^(0|[1-9]\d*)$/.test(s)||!Number.isSafeInteger(Number(s)))fail();return Number(s);};
function score(s,category){if(!/^-?(0|[1-9]\d*)$/.test(s)||s==="-0")fail();const n=BigInt(s);if(n< -9223372036854775807n||n>9223372036854775807n||n<0n&&category!=="Weekly Earnings")fail();return n;}
export function parseRankedLeaderboard(raw,category){
 if(!rankedCategories.includes(category))fail();const [v,w,...lines]=typed(raw).split("|");if(v!=="v1"||lines.length>10)fail();const week=uint(w),seen=new Set();let prev=null,ownerPrev="";
 if(["Wealth","All-time Referral"].includes(category)&&week!==0)fail();
 const rows=lines.map(line=>{const [owner,point,id,name,gender,appearance,role,...rest]=line.split(","),points=score(point,category),playerId=uint(id);if(rest.length||!validAddress(owner)||seen.has(owner)||prev!==null&&(points>prev||points===prev&&owner<=ownerPrev)||!["","Farmer","Rancher","Chef","Craftsman"].includes(role))fail();if(playerId?(!validUsername(name)||!["male","female"].includes(gender)||appearance!=="1"):(name!==""||gender!==""||appearance!=="0"))fail();seen.add(owner);prev=points;ownerPrev=owner;return {owner,points:point,playerId,name,gender,role};});
 return {category,week,rows};
}
export async function readRankedBoards(rpc=createRpc()){
 return Promise.all(rankedCategories.map(c=>rpc.queryRealm(WORLD_V013_REALM,"RankedLeaderboard",c).then(v=>parseRankedLeaderboard(v,c))));
}
