import {stellarChatEnvironment,stellarModerationEnabled,listStellarReports,reviewStellarReport} from '../server/stellar-chat-moderation.mjs';
import {moderatorAuthorized} from '../server/chat-moderation.mjs';
import {createPresenceStore} from '../server/village-presence.mjs';
// Operator-only endpoint: no browser cookie, wallet proof or visitor token authorizes reviews.
export function createStellarModerationHandler({env=process.env,clock=Date.now,makeStore=()=>createPresenceStore(env)}={}){
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const reply=(n,body)=>res.status(n).json(body);
  if(req.method!=='POST'){res.setHeader('Allow','POST');return reply(405,{error:'POST required'});}
  if(!stellarModerationEnabled(env)||!moderatorAuthorized(req.headers.authorization,env.STELLAR_CHAT_MODERATOR_TOKEN)||req.headers.origin!==undefined||!/^application\/json(?:\s*;.*)?$/i.test(req.headers['content-type']??''))return reply(403,{error:'Moderator access unavailable'});
  try{
   const raw=typeof req.body==='string'?req.body:JSON.stringify(req.body??null);if(Buffer.byteLength(raw)>1024||Number(req.headers['content-length']||0)>1024)return reply(413,{error:'Request too large'});
   const b=JSON.parse(raw);if(!b||!['list','review'].includes(b.op)||Object.keys(b).some(k=>!(b.op==='list'?['op','day','offset']:['op','day','id','decision','seconds']).includes(k)))throw Error('Invalid operation');
   const store=makeStore();if(!store)throw Error('Unavailable');
   const args={store,environment:stellarChatEnvironment(env),day:b.day,now:clock()};return reply(200,b.op==='list'?await listStellarReports({...args,offset:b.offset}):await reviewStellarReport({...args,id:b.id,decision:b.decision,seconds:b.seconds}));
  }catch{return reply(400,{error:'Moderation operation unavailable'});}
 };
}
export default createStellarModerationHandler();
