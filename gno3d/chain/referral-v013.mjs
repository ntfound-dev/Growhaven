import {WORLD_V015_REALM} from "./onboarding-v015.mjs";
import {WORLD_V013_REALM,validAddress,createRpc} from "./gno-rpc.mjs";
import {validReferralCode} from "./character-v012.mjs";
const states=new Set(["Registered","Pending","Qualified","Rewarded","Invalid"]);
const fail=()=>{throw Error("Invalid referral response");};
function typed(raw){const m=/^\("([^"\\]*)" string\)$/.exec(String(raw).trim());if(!m)fail();return m[1];}
function integer(s,max=1000000000){if(!/^(0|[1-9]\d*)$/.test(s)||!Number.isSafeInteger(Number(s))||Number(s)>max)fail();return Number(s);}
export function parseReferralProfile(raw){
 const value=typed(raw);if(value==="uncreated")return null;
 const p=value.split("|");if(p.length!==6||p[0]!=="v1"||!validReferralCode(p[2])||!states.has(p[4]))fail();
 const id=integer(p[1]),parent=integer(p[3]),count=integer(p[5]);if(!id||p[2]!=="GH-"+id||parent>=id)fail();
 return {id,code:p[2],parent,status:p[4],count};
}
export function parseReferralHistory(raw,cursor=0){
 const value=typed(raw);if(value==="uncreated")return {total:0,next:0,rows:[]};
 const p=value.split("|");if(p[0]!=="v1"||p.length<3||p.length>28||!Number.isSafeInteger(cursor)||cursor<0)fail();
 const total=integer(p[1]),next=integer(p[2]),seen=new Set();
 const rows=p.slice(3).map(v=>{const [idRaw,status,t,...extra]=v.split(","),id=integer(idRaw),registeredAt=integer(t,Number.MAX_SAFE_INTEGER);if(extra.length||!id||!registeredAt||!states.has(status)||seen.has(id))fail();seen.add(id);return {id,status,registeredAt};});
 if(cursor+rows.length>total||next!==(cursor+rows.length<total?cursor+rows.length:0))fail();
 return {total,next,rows};
}
export const referralRealmSupported=realm=>[WORLD_V013_REALM,WORLD_V015_REALM].includes(realm);
export function inviteLink(code,base,realm=WORLD_V013_REALM){
 if(!validReferralCode(code)||!referralRealmSupported(realm))fail();
 const url=new URL(base);if(!["http:","https:"].includes(url.protocol))fail();
 url.search="";if(realm===WORLD_V015_REALM)url.searchParams.set("release","v015");url.searchParams.set("ref",code);url.hash="account-setup";return url.href;
}
export async function readReferral(account,{rpc=createRpc(),cursor=0,realm=WORLD_V013_REALM}={}){
 if(!referralRealmSupported(realm)||!validAddress(account)||!Number.isSafeInteger(cursor)||cursor<0||cursor>1000000000)fail();
 const profile=parseReferralProfile(await rpc.queryRealm(realm,"ReferralProfile",account));
 if(!profile)return {profile:null,total:0,next:0,rows:[]};
 return {profile,...parseReferralHistory(await rpc.queryRealm(realm,"ReferralHistory",[account,cursor,25]),cursor)};
}

export function parseReferralRewards(raw){
 const value=typed(raw);if(["uncreated","unclaimed"].includes(value))return null;
 const p=value.split("|");if(p.length!==10||p[0]!=="v1")fail();
 const [valid,weekly,points]=p.slice(1,4).map(v=>integer(v));
 if(weekly>valid||points!==valid||[p[4],p[7],p[8],p[9]].some(v=>!["true","false"].includes(v)))fail();
 return {valid,weekly,points,achievement:p[4]==="true",banner:integer(p[5]),crest:integer(p[6]),weeklyBadge:p[7]==="true",qualificationEnabled:p[8]==="true",rewardsEnabled:p[9]==="true"};
}
export async function readReferralRewards(account,rpc=createRpc(),realm=WORLD_V013_REALM){
 if(!referralRealmSupported(realm)||!validAddress(account))fail();return parseReferralRewards(await rpc.queryRealm(realm,"ReferralRewards",account));
}
