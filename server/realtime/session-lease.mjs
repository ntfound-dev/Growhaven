import {randomBytes} from "node:crypto";
const TTL_MS=45000;
const CLAIM=`if redis.call("GET",KEYS[1])==ARGV[1] then return redis.call("PEXPIRE",KEYS[1],ARGV[2]) end if redis.call("SET",KEYS[1],ARGV[1],"PX",ARGV[2],"NX") then return 1 end return 0`;
const RELEASE=`if redis.call("GET",KEYS[1])~=ARGV[1] then return 0 end return redis.call("DEL",KEYS[1])`;
export function createSessionLease({store,world,visitor}){
 if(typeof store!=="function"||!["legacy","v013"].includes(world)||typeof visitor!=="string"||! /^[a-f0-9]{64}$/.test(visitor))throw Error("Invalid lease");
 const key="growhaven:realtime:local:lease:"+world+":"+visitor,owner=randomBytes(32).toString("hex");let held=false;
 return {
  async refresh(){const result=await store(["EVAL",CLAIM,1,key,owner,TTL_MS]);if(result!==0&&result!==1)throw Error("Invalid lease result");held=result===1;return held;},
  async release(){if(!held)return;held=false;await store(["EVAL",RELEASE,1,key,owner]);}
 };
}
