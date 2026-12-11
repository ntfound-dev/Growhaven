// Operator-run bounded index sync. No secret output, no wallet access.
// Run repeatedly from a controlled worker; do not expose it as public HTTP.
import {createMarketReader} from "../../../server/world-market-reader.mjs";
import {createMarketIndex} from "../../../server/world-market-index.mjs";
import {createRedisRest} from "../../../server/village-presence.mjs";
const raw=process.argv[2]??"1";
if(!/^([1-9]|10)$/.test(raw))throw Error("Pass a bounded step count 1–10");
try{
 const redis=createRedisRest({url:process.env.UPSTASH_REDIS_REST_URL,token:process.env.UPSTASH_REDIS_REST_TOKEN});
 if(!redis)throw Error("Missing Redis configuration");
 const index=createMarketIndex({redis,reader:createMarketReader()});
 for(let i=0;i<Number(raw);i++){
  const orders=await index.sync("orders"),barters=await index.sync("barters");
  console.log(JSON.stringify({orders,barters}));
  if(orders.reason==="idle"&&barters.reason==="idle")break;
 }
}catch{console.error("Market sync failed; check Redis configuration and live canonical realm. No checkpoint advanced for a failed commit.");process.exitCode=1;}
