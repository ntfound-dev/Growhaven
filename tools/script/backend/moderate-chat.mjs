// Trusted operator terminal only. Never put the token in arguments or source.
const [op,dayArg,id,decision,secondsArg]=process.argv.slice(2);
const origin=process.env.MODERATION_ORIGIN,token=process.env.CHAT_MODERATOR_TOKEN;
const usage="Usage: node tools/script/backend/moderate-chat.mjs list [UTC-day-number] [offset] | review UTC-day-number report-id dismiss | review UTC-day-number report-id mute 600|3600|86400";
if(!["list","review"].includes(op)||!origin||!token||token.length<32){console.error(usage);process.exit(1);}
const url=new URL(origin);if(url.protocol!=="https:"||url.origin!==origin){console.error("HTTPS origin required");process.exit(1);}
const day=dayArg===undefined?Math.floor(Date.now()/86400000):Number(dayArg);
const body=op==="list"?{op,day,offset:Number(id??0)}:{op,day,id,decision,...(secondsArg?{seconds:Number(secondsArg)}:{})};
const response=await fetch(origin+"/api/chat-moderation",{method:"POST",redirect:"error",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
if(!response.ok){console.error("Moderation request failed:",response.status);process.exit(1);}
const value=await response.json();console.log(JSON.stringify({day,...value},null,2));
