import {PLAYER_SESSION_TTL} from "./player-auth.mjs";
export const PLAYER_COOKIE="__Host-growhaven-player";
const valid=id=>typeof id==="string"&&/^[A-Za-z0-9_-]{43}$/.test(id);
export function playerCookieId(header){
 if(typeof header!=="string"||header.length>8192)return null;
 const matches=header.split(";").map(v=>v.trim()).filter(v=>v.startsWith(PLAYER_COOKIE+"="));
 if(matches.length!==1)return null;const id=matches[0].slice(PLAYER_COOKIE.length+1);return valid(id)?id:null;
}
export function playerCookie(id=null){
 if(id!==null&&!valid(id))throw Error("Invalid session cookie");
 return PLAYER_COOKIE+"="+(id??"")+"; Path=/; Max-Age="+(id===null?0:PLAYER_SESSION_TTL)+"; HttpOnly; Secure; SameSite=Lax";
}
