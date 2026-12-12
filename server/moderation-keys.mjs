// All moderation keys for one deployment share a Redis cluster slot.
// The bounded report queue and temporary sanctions are not presence state.
export function moderationPrefix(environment){
 if(!["production","preview"].includes(environment))throw Error("Invalid moderation environment");
 return "growhaven:moderation:{"+environment+"}:";
}
export function reportBucket(environment,day){
 if(!Number.isSafeInteger(day)||day<0)throw Error("Invalid report day");
 return moderationPrefix(environment)+"reports:"+day;
}
export function chatMuteKeys(environment,world,visitor,author){
 if(!["legacy","v012","v013","v015"].includes(world)||typeof visitor!=="string"||! /^[a-f0-9]{64}$/.test(visitor))throw Error("Invalid mute target");
 const prefix=moderationPrefix(environment)+"mute:"+world+":";
 const result=[prefix+"visitor:"+visitor];
 if(author!==null&&author!==undefined){
  if(!Array.isArray(author)||!Number.isSafeInteger(author[0])||author[0]<1||author[0]>1000000000||!["v013","v015"].includes(world))throw Error("Invalid author");
  result.push(prefix+"player:"+author[0]);
 }
 return result;
}
