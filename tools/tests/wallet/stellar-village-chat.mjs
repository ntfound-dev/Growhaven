import assert from 'node:assert/strict';
import {stellarChatMessage} from '../../../app/chain/stellar-chat-message.mjs';
import {stellarVillageAdapter,rememberStellarAccount} from '../../../app/chain/stellar-village.mjs';

const account='G'+'A'.repeat(55),origin='https://example.test',nonce='c'.repeat(64);
const store=new Map();
Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{
 setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k)
}});
Object.defineProperty(globalThis,'location',{configurable:true,value:{origin,pathname:'/app/village.html',search:'?network=stellar&realm=v013'}});

assert.equal(stellarChatMessage({origin:'http://127.0.0.1:4173',role:'Village',account,nonce}).includes('Origin: http://127.0.0.1:4173'),true);
assert.throws(()=>stellarChatMessage({origin:'http://example.test',role:'Village',account,nonce}),/Invalid chat challenge/);

let signed=null,verified=false,sent=null;
const previousFetch=globalThis.fetch;
globalThis.fetch=async(url,options)=>{
 assert.equal(url,'/api/stellar-presence');
 const body=JSON.parse(options.body);
 if(body.op==='update'){
  if(body.chat){sent=body.chat;assert.equal(verified,true);}
  return {ok:true,json:async()=>({state:'ok',visitors:[],chatEnabled:true,chatRejected:false})};
 }
 if(body.op==='chat-begin'){
  assert.equal(body.account,account);assert.equal(body.role,'Village');
  return {ok:true,json:async()=>({nonce,message:stellarChatMessage({origin,role:'Village',account,nonce})})};
 }
 if(body.op==='chat-finish'){
  assert.equal(body.nonce,nonce);assert.equal(body.signature,'f'.repeat(128));verified=true;
  return {ok:true,json:async()=>({label:'Key '+'e'.repeat(16)})};
 }
 if(body.op==='leave')return {ok:true,json:async()=>({state:'left'})};
 throw Error('Unexpected presence op '+body.op);
};

try{
 rememberStellarAccount(account);
 let loads=0,signCalls=0;
 const adapter=stellarVillageAdapter(async()=>{
  loads++;
  return {
   account:()=>account,
   pending:()=>null,
   resume:async expected=>{assert.equal(expected,account);return account;},
   signChat:async fields=>{
    signCalls++;
    signed=fields;
    assert.equal(fields.account,account);assert.equal(fields.role,'Village');assert.equal(fields.origin,origin);assert.equal(fields.nonce,nonce);
    return 'f'.repeat(128);
   }
  };
 });
 const presence=adapter.presence({onVisitors(){},onStatus(){}});
 presence.start();
 await presence.tick(0,0,0);
 assert.equal(presence.active(),true);
 assert.equal(presence.needsVerification(),true);
 assert.equal(presence.say('Hello'),false);
 await presence.verify();
 assert.equal(loads,1);
 assert.equal(signCalls,1);
 assert.equal(signed.account,account);
 assert.equal(presence.needsVerification(),false);
 assert.equal(presence.say('Hello village'),true);
 await presence.tick(0,0,5000);
 assert.equal(sent,'Hello village');
 presence.stop();
 console.log('PASS Stellar Public Village chat verifies a connected wallet and sends after SEP-53 proof');
}finally{
 globalThis.fetch=previousFetch;
 rememberStellarAccount(null);
}
