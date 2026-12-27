import test from 'node:test';
import assert from 'node:assert/strict';
import {createStellarPresenceHandler,stellarPresenceNamespace} from '../../../api/stellar-presence.mjs';
import {presenceNamespace,presenceRoom} from '../../../server/village-presence.mjs';
import {createStellarPresence,stellarWirePosition} from '../../../app/chain/stellar-presence.mjs';
const token='a'.repeat(64),peer='b'.repeat(64);
test('Stellar endpoint is isolated, anonymous, same-origin and rate-limited',async()=>{
 const calls=[];let limit=1;
 const handler=createStellarPresenceHandler({env:{VERCEL_ENV:'production',PRESENCE_RATE_SECRET:'ci-test-secret-long'},clock:()=>1000,getSource:()=> '192.0.2.10',makeStore:()=>async c=>{calls.push(c);return c[2]===1?limit:['ok',peer,'[1,2]'];}});
 const invoke=async(body,origin='https://example.test')=>{let code,value;await handler({method:'POST',headers:{host:'example.test',origin},body},{setHeader(){},status(n){code=n;return this;},json(v){value=v;return v;}});return {code,value};};
 const body={op:'update',role:'Farmer',token,x:1,z:2};assert.equal((await invoke(body)).code,200);
 assert.match(calls[1][3],/stellar-testnet-v1:farmer/);assert.equal(calls[1][6],presenceRoom(token,1).id);assert.equal(calls[1].at(-1),'[1,2]');
 assert.notEqual(stellarPresenceNamespace('production','Farmer'),presenceNamespace('production','v013'));
 assert.notEqual(stellarPresenceNamespace('production','Farmer'),stellarPresenceNamespace('preview','Farmer'));
 assert.notEqual(stellarPresenceNamespace('production','Farmer'),stellarPresenceNamespace('production','Chef'));
 for(const patch of [{wallet:'GABC'},{role:'arbitrary'},{x:8},{estateOwner:'x'}])assert.equal((await invoke({...body,...patch})).code,400);
 const unverified=await invoke({...body,chat:'hi'});assert.equal(unverified.code,200);assert.equal(unverified.value.chatEnabled,true);assert.equal(unverified.value.chatRejected,true);
 assert.equal((await invoke(body,'https://evil.test')).code,403);assert.equal(calls.length,5);
 limit=0;assert.equal((await invoke(body)).code,429);assert.equal(calls.length,6);
});
test('opt-in client throttles, removes stale peers, and never shares wallet or identity',async()=>{
 let calls=[],visitors=[],status='',fail=false;
 const p=createStellarPresence({role:'Chef',makeToken:()=>token,request:async b=>{calls.push(b);if(fail&&b.op==='update')throw Error('offline');return {state:'ok',visitors:[{id:peer,x:1,z:2}]};},onVisitors:v=>visitors=v,onStatus:s=>status=s});
 await p.tick({x:0,z:0},0);assert.equal(calls.length,0);p.start();await p.tick({x:19,z:31},0);
 assert.deepEqual(calls[0],{op:'update',token,role:'Chef',...stellarWirePosition({x:19,z:31})});assert.equal(visitors.length,1);
 await p.tick({x:0,z:0},4999);assert.equal(calls.length,1);fail=true;await p.tick({x:0,z:0},5000);await Promise.resolve();await Promise.resolve();
 assert.equal(p.active(),false);assert.equal(visitors.length,0);assert.match(status,/Solo/);assert.equal(calls.at(-1).op,'leave');
});

test('Public Village uses one fixed room for all professions and no account data',async()=>{
 assert.notEqual(stellarPresenceNamespace('production','Village'),stellarPresenceNamespace('production','Farmer'));
 const calls=[];const p=createStellarPresence({role:'Village',makeToken:()=>token,request:async b=>{calls.push(b);return {state:'ok',visitors:[]};}});
 p.start();await p.tick({x:0,z:0},0);assert.equal(calls[0].role,'Village');assert.deepEqual(Object.keys(calls[0]).sort(),['op','role','token','x','z']);p.stop();
});

import {stellarChatMessage} from '../../../app/chain/stellar-chat-message.mjs';
test('chat client verifies only locally reconstructed room challenge and never sends before proof',async()=>{
 const account='G'+'A'.repeat(55),nonce='c'.repeat(64),origin='https://example.test',calls=[];
 const p=createStellarPresence({role:'Village',origin:()=>origin,makeToken:()=>token,request:async body=>{calls.push(body);if(body.op==='chat-begin')return {nonce,message:stellarChatMessage({origin,role:'Village',account,nonce})};if(body.op==='chat-finish')return {label:'Key '+'e'.repeat(16)};return {state:'ok',visitors:[],chatEnabled:true};}});
 p.start();await p.tick({x:0,z:0},0);assert.equal(p.say('Hi'),false);
 await p.verifyChat(account,async challenge=>{assert.equal(challenge.nonce,nonce);return 'f'.repeat(128);});
 assert.equal(p.say('Hi'),true);await p.tick({x:0,z:0},5000);assert.equal(calls.at(-1).chat,'Hi');assert.equal(calls.at(-1).account,undefined);
 p.stop();assert.equal(p.say('Hi'),false);
});
import {generateKeyPairSync} from 'node:crypto';
function stellarAddress(key){
 const b=Buffer.concat([Buffer.from([48]),key.export({format:'der',type:'spki'}).subarray(-32),Buffer.alloc(2)]);
 let crc=0;for(const value of b.subarray(0,33)){crc^=value<<8;for(let i=0;i<8;i++)crc=((crc<<1)^((crc&0x8000)?0x1021:0))&0xffff;}b.writeUInt16LE(crc,33);
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let acc=0,bits=0,out='';for(const x of b){acc=(acc<<8)|x;bits+=8;while(bits>=5){bits-=5;out+=alphabet[(acc>>bits)&31];}}return out;
}
test('production Public Village chat can begin a wallet challenge unless explicitly disabled',async()=>{
 const account=stellarAddress(generateKeyPairSync('ed25519').publicKey),calls=[];
 const invoke=async(env,body)=>{
  let code,value;
  const handler=createStellarPresenceHandler({env:{PRESENCE_RATE_SECRET:'ci-test-secret-long',...env},getSource:()=>'192.0.2.10',makeStore:()=>async c=>{calls.push(c);if(c[0]==='EVAL'||c[2]===1)return 1;if(c[0]==='SET')return 'OK';return 1;}});
  await handler({method:'POST',headers:{host:'example.test',origin:'https://example.test'},body},{setHeader(){},status(n){code=n;return this;},json(v){value=v;return v;}});
  return {code,value};
 };
 const begin={op:'chat-begin',token,role:'Village',account};
 const enabled=await invoke({VERCEL_ENV:'production'},begin);
 assert.equal(enabled.code,200);assert.equal(enabled.value.nonce.length,64);assert.match(enabled.value.message,/Growhaven Stellar Testnet chat key verification v1/);
 assert.match(calls.find(c=>c[0]==='SET')[1],/growhaven:presence:production:stellar-testnet-v1:village:chat:/);
 assert.equal((await invoke({VERCEL_ENV:'production',STELLAR_CHAT_ENABLED:'false'},begin)).code,400);
 assert.equal((await invoke({VERCEL_ENV:'preview'},begin)).code,400);
});

import {createStellarModerationHandler} from '../../../api/stellar-chat-moderation.mjs';
test('moderation operator rejects browser origins and invalid bearer, including production',async()=>{
 const env={VERCEL_ENV:'preview',STELLAR_CHAT_ENABLED:'true',STELLAR_CHAT_REPORT_SECRET:'s'.repeat(32),STELLAR_CHAT_MODERATOR_TOKEN:'m'.repeat(32)};
 const invoke=async(e,headers)=>{let code;await createStellarModerationHandler({env:e,clock:()=>86400000,makeStore:()=>async()=>[]})({method:'POST',headers:{'content-type':'application/json',...headers},body:{op:'list',day:1}},{setHeader(){},status(n){code=n;return this;},json(){}});return code;};
 const auth={authorization:'Bearer '+env.STELLAR_CHAT_MODERATOR_TOKEN};assert.equal(await invoke(env,auth),200);assert.equal(await invoke(env,{}),403);assert.equal(await invoke(env,{...auth,origin:'https://example.test'}),403);assert.equal(await invoke({...env,VERCEL_ENV:'production'},auth),200);assert.equal(await invoke({VERCEL_ENV:'production'},auth),403);
});
