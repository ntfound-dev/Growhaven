import {createHmac} from "node:crypto";
import {presenceSourceBucket} from "./village-presence.mjs";
export const AUTH_RATE_LIMIT=20,AUTH_RATE_WINDOW=60;
const SCRIPT=`
local n=redis.call("INCR",KEYS[1])
if n==1 then redis.call("EXPIRE",KEYS[1],ARGV[1]) end
if n>tonumber(ARGV[2]) then return 0 end
return 1
`;
export function playerAuthRateCommand({environment,ip,secret}){
 if(!["production","preview"].includes(environment)||typeof secret!=="string"||Buffer.byteLength(secret)<32)throw Error("Auth rate configuration unavailable");
 const digest=createHmac("sha256",secret).update(JSON.stringify(["player-auth-rate-v1",environment,presenceSourceBucket(ip)])).digest("hex");
 return ["EVAL",SCRIPT,1,"growhaven:player-auth-rate:"+environment+":"+digest,AUTH_RATE_WINDOW,AUTH_RATE_LIMIT];
}
