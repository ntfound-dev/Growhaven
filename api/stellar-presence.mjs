import {stellarChatEnabled,stellarModerationEnabled,stellarEvidence,reportStellarChat,stellarChatMuted} from '../server/stellar-chat-moderation.mjs';
import {presenceRoom} from '../server/village-presence.mjs';
import {beginStellarChat,finishStellarChat,stellarChatText,revokeStellarChat} from '../server/stellar-chat-auth.mjs';
import {presenceCommand,parsePresence,sourceRateCommand,createPresenceStore,presenceRedisConfig} from '../server/village-presence.mjs';
const roles=['Farmer','Rancher','Chef','Craftsman','Village'];
// Anonymous position by default. Chat requires a SEP-53 key proof.
// Preview chat stays opt-in; production chat is enabled unless explicitly disabled.
export function stellarPresenceNamespace(environment,role){
 if(!['production','preview'].includes(environment)||!roles.includes(role))throw Error('Invalid Stellar presence scope');
 return 'growhaven:presence:'+environment+':stellar-testnet-v1:'+role.toLowerCase();
}
export function createStellarPresenceHandler({env=process.env,clock=Date.now,makeStore=()=>createPresenceStore(env),getSource=req=>req.headers['x-vercel-forwarded-for']}={}){
 return async function handler(req,res){
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const reply=(code,value)=>res.status(code).json(value);
  if(req.method!=='POST'){res.setHeader('Allow','POST');return reply(405,{error:'POST required'});}
  if(typeof req.headers.host!=='string'||req.headers.origin!=='https://'+req.headers.host)return reply(403,{error:'Same-origin request required'});
  if(Number(req.headers['content-length']||0)>4096)return reply(413,{error:'Request too large'});
  let input,command,namespace;
  const environment=env.VERCEL_ENV==='production'?'production':'preview';
  const chatEnabled=stellarChatEnabled(env),reportsEnabled=stellarModerationEnabled(env),origin=req.headers.origin;
  try{
   input=typeof req.body==='string'?JSON.parse(req.body):req.body;
   if(!input||typeof input!=='object'||Array.isArray(input)||Buffer.byteLength(JSON.stringify(input))>(input.op==='chat-report'?4096:512))throw Error('Invalid request');
   const fields={update:['op','token','role','x','z',...(chatEnabled?['chat']:[])],leave:['op','token','role'],...(chatEnabled?{'chat-begin':['op','token','role','account'],'chat-finish':['op','token','role','nonce','signature'],'chat-report':['op','token','role','evidence','reason']}: {})};
   const keys=Object.hasOwn(fields,input.op)?fields[input.op]:null;if(!keys||typeof input.token!=='string'||!(/^[a-f0-9]{64}$/).test(input.token))throw Error('Invalid operation');
   if(!Object.keys(input).every(k=>keys.includes(k)))throw Error('Unexpected field');
   namespace=stellarPresenceNamespace(environment,input.role);
   if(input.op==='update'&&(!Number.isFinite(input.x)||Math.abs(input.x)>7||!Number.isFinite(input.z)||Math.abs(input.z)>11))throw Error('Invalid position');
   if(input.op==='update'||input.op==='leave')command=presenceCommand({...input,chat:undefined},{namespace,roomCount:1,now:clock()});
  }catch{return reply(400,{error:'Invalid Stellar visitor request'});}
  try{
   const rate=sourceRateCommand({namespace:'growhaven:presence:'+environment,ip:getSource(req),secret:env.PRESENCE_RATE_SECRET||presenceRedisConfig(env)?.token,token:input.token});
   const store=makeStore();if(!store)return reply(503,{error:'Stellar presence unavailable'});
   const permitted=await store(rate);if(permitted===0){res.setHeader('Retry-After','60');return reply(429,{error:'Visitor request limit reached'});}if(permitted!==1)throw Error('Invalid rate result');
   const config={namespace,token:input.token,origin,role:input.role,store};
   if(input.op==='chat-begin'||input.op==='chat-finish'){
    try{return reply(200,input.op==='chat-begin'?await beginStellarChat({...config,account:input.account}):await finishStellarChat({...config,nonce:input.nonce,signature:input.signature}));}
    catch{return reply(400,{error:'Chat verification unavailable or rejected'});}
   }
   const reporter=presenceRoom(input.token,1).id,secret=env.STELLAR_CHAT_REPORT_SECRET;
   if(input.op==='chat-report'){
    if(!reportsEnabled)return reply(400,{error:'Report expired or invalid'});
    try{const status=await reportStellarChat({secret,evidence:input.evidence,reason:input.reason,reporter,namespace,now:clock(),store});return reply(status==='full'?429:200,{status});}catch{return reply(400,{error:'Report expired or invalid'});}
   }
   let chatRejected=false;
   if(input.op==='update'&&input.chat!==undefined){
    const chat=await stellarChatText({...config,text:input.chat});chatRejected=!chat||(reportsEnabled&&await stellarChatMuted({store,chat,environment}));
    if(!chatRejected)command=presenceCommand({...input,chat},{namespace,roomCount:1,now:clock()});
   }
   if(input.op==='leave'&&chatEnabled)await revokeStellarChat(config);
   const result=parsePresence(await store(command));
   if(result.state==='rate'||result.state==='full')return reply(429,{error:'Shared room busy'});
   // Reject rather than forward unexpected data from a corrupted or mixed namespace.
   if(result.visitors.some(v=>v.appearance!==undefined||Math.abs(v.x)>7||v.chat&&(v.chat.length!==2||!/^Key [a-f0-9]{16}: /.test(v.chat[1]))))throw Error('Invalid Stellar snapshot');
   if(!chatEnabled)result.visitors=result.visitors.map(({id,x,z})=>({id,x,z}));
   else result.visitors=result.visitors.map(v=>v.chat&&reportsEnabled?{...v,reportEvidence:stellarEvidence({secret,namespace,reporter,visitor:v,now:clock()})}:v);
   return reply(200,{...result,...(chatEnabled?{chatEnabled:true,chatRejected}:{})});
  }catch{return reply(503,{error:'Stellar presence unavailable'});}
 };
}
export default createStellarPresenceHandler();
