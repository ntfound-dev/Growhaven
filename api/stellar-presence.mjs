import {presenceCommand,parsePresence,sourceRateCommand,createPresenceStore,presenceRedisConfig} from '../server/village-presence.mjs';
const roles=['Farmer','Rancher','Chef','Craftsman','Village'];
// Only a coarse anonymous scene coordinate is shared. No wallet, account,
// owner, chat, cosmetics, inventory, or economic identity is accepted.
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
  if(Number(req.headers['content-length']||0)>512)return reply(413,{error:'Request too large'});
  let input,command,namespace;
  const environment=env.VERCEL_ENV==='production'?'production':'preview';
  try{
   input=typeof req.body==='string'?JSON.parse(req.body):req.body;
   if(!input||typeof input!=='object'||Array.isArray(input)||JSON.stringify(input).length>512)throw Error('Invalid request');
   const keys=input.op==='update'?['op','token','role','x','z']:['op','token','role'];
   if(!Object.keys(input).every(k=>keys.includes(k)))throw Error('Unexpected field');
   namespace=stellarPresenceNamespace(environment,input.role);
   if(input.op==='update'&&(!Number.isFinite(input.x)||Math.abs(input.x)>7||!Number.isFinite(input.z)||Math.abs(input.z)>11))throw Error('Invalid position');
   command=presenceCommand(input,{namespace,roomCount:1,now:clock()});
  }catch{return reply(400,{error:'Invalid Stellar visitor request'});}
  try{
   const rate=sourceRateCommand({namespace:'growhaven:presence:'+environment,ip:getSource(req),secret:env.PRESENCE_RATE_SECRET||presenceRedisConfig(env)?.token,token:input.token});
   const store=makeStore();if(!store)return reply(503,{error:'Stellar presence unavailable'});
   const permitted=await store(rate);if(permitted===0){res.setHeader('Retry-After','60');return reply(429,{error:'Visitor request limit reached'});}if(permitted!==1)throw Error('Invalid rate result');
   const result=parsePresence(await store(command));
   if(result.state==='rate'||result.state==='full')return reply(429,{error:'Shared room busy'});
   // Reject rather than forward unexpected data from a corrupted or mixed namespace.
   if(result.visitors.some(v=>Object.keys(v).length!==3||Math.abs(v.x)>7))throw Error('Invalid Stellar snapshot');
   return reply(200,result);
  }catch{return reply(503,{error:'Stellar presence unavailable'});}
 };
}
export default createStellarPresenceHandler();
