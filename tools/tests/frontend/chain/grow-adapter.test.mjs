import test from "node:test";
import assert from "node:assert/strict";
import {createGrowAdapter,GROW_LIVE} from "../../../../app/chain/grow-adapter.mjs";
import {createRpc,GROW_REALM,GNO_CHAIN_ID,normalizeHash} from "../../../../app/chain/gno-rpc.mjs";
const a="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",hash=normalizeHash("ab".repeat(32));
function fixture(){
 const store=new Map(),calls=[];let decision="(0 int)",grant='("missing" string)',refund="(0 int64)",q="(700 int64)",fail=false,receipt="pending";
 const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const rpc={status:async()=>({chainId:GNO_CHAIN_ID,height:10}),queryRealm:async(r,m,arg)=>{
 assert.equal(r,GROW_REALM);return {TotalSupply:"(100000000000000 int64)",BalanceOf:"(0 int64)",PresaleState:'("v1|100|100|2000000000|1700" string)',PresaleDecision:decision,SaleGrant:grant,PresaleRefundable:refund,PresaleQuote:q}[m];},transaction:async h=>({hash:h,status:receipt,...(receipt==="pending"?{}:{height:11})})};
 const wallet={connect:async()=>a,submit:async(...args)=>{calls.push(args);if(fail)throw Error("wallet disconnected");return hash;}};
 const make=()=>createGrowAdapter({rpc,wallet,storage,enabled:true});
 return {make,storage,calls,setQuote:v=>q=v,setFail:v=>fail=v,setReceipt:v=>receipt=v,setCanceled:()=>{decision="(2 int)";grant='("v1|7000000|0|0" string)';refund="(700 int64)";}};
}
test("default release gate prevents wallet and RPC use",async()=>{
 assert.equal(GROW_LIVE,false);const adapter=createGrowAdapter({wallet:{connect(){throw Error("unexpected wallet");}}});
 assert.equal(adapter.available,false);await assert.rejects(adapter.connect(),/not verified/);
});
test("fresh quote, single pending payment, receipt and reload scope",async()=>{
 const f=fixture(),api=f.make(),s=await api.connect();assert.equal(await api.quote(s,"7"),"700");
 await assert.rejects(api.submit(s,{action:"BuyPresale",args:["7","699"]}),/quote changed/);
 assert.equal(f.calls.length,0);
 const r=await api.submit(s,{action:"BuyPresale",args:["7","700"]});assert.equal(r.status,"pending");
 assert.deepEqual(f.calls[0],[a,GROW_REALM,{action:"BuyPresale",args:["7","700"]}]);
 await assert.rejects(api.submit(s,{action:"BuyPresale",args:["7","700"]}),/Resolve/);
 const reload=f.make(),next=await reload.connect();assert.equal(reload.recovery(next).hash,hash);
 assert.equal((await reload.receipt(next,hash)).status,"pending");
 f.setReceipt("confirmed");assert.equal((await reload.receipt(next,hash)).status,"confirmed");assert.equal(reload.recovery(next),null);
});
test("unknown wallet result stays locked and canceled refund is zero send",async()=>{
 const f=fixture(),api=f.make(),s=await api.connect();
 await assert.rejects(api.submit(s,{action:"RefundPresale",args:[]}),/No refundable/);
 f.setFail(true);await assert.rejects(api.submit(s,{action:"BuyPresale",args:["7","700"]}),/disconnected/);
 assert.equal(api.recovery(s).state,"request");
 await assert.rejects(api.submit(s,{action:"BuyPresale",args:["7","700"]}),/Resolve/);
 api.acknowledgeUnknown(s);f.setFail(false);f.setCanceled();
 await assert.rejects(api.submit(s,{action:"ClaimSale",args:["public_presale"]}),/No claimable/);
 assert.equal((await api.submit(s,{action:"RefundPresale",args:[]})).status,"pending");
});
test("RPC allowlist encodes only exact GROW queries",async()=>{
 const expr=[];const rpc=createRpc(async url=>{
 const hex=url.searchParams.get("data").slice(2);expr.push(Buffer.from(hex,"hex").toString());
 return {ok:true,json:async()=>({result:{response:{ResponseBase:{Error:null,Data:btoa("(700 int64)")}}}})};
 });
 await rpc.queryRealm(GROW_REALM,"PresaleQuote","7");await rpc.queryRealm(GROW_REALM,"SaleGrant",a);
 assert.deepEqual(expr,[GROW_REALM+".PresaleQuote(7)",GROW_REALM+'.SaleGrant("public_presale","'+a+'")']);
 await assert.rejects(rpc.queryRealm(GROW_REALM,"PresaleQuote","7);panic("));
 await assert.rejects(rpc.queryRealm(GROW_REALM+"/other","PresaleQuote","7"));
 await assert.rejects(rpc.queryRealm(GROW_REALM,"ReleasePresaleProceeds"));
});
