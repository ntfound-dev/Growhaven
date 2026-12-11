import test from "node:test";
import assert from "node:assert/strict";
import {GROW_REALM,MARKET_V01_REALM,WORLD_V01_REALM} from "../../../../app/chain/gno-rpc.mjs";
import {marketCall,marketCommand,marketPayment,validateMarketQuote} from "../../../../app/chain/market-v01-contract.mjs";
import {createMarketV01Adapter} from "../../../../app/chain/market-v01-adapter.mjs";
const a="g1gem8kv0ju5x78vyjed7ug90ya26hava5wsry86",b="g17nkc2nq88j7kg8rteg6n7sawjvkq09sqx5kn4s",actor="g1e8sqdn86fue2qf2m66qpxl32ueykupfx3dzp7z";
const command={action:"BuyCommodity",args:[1,b,"corn",2,"100000","2000"]};
const raw=s=>'("'+s+'" string)';
test("manual market calls preserve exact amounts, reject wrong scope and unknown commands",()=>{
 const tx=marketCall(a,MARKET_V01_REALM,command);
 assert.deepEqual(tx.messages[0].value,{caller:a,send:"",pkg_path:MARKET_V01_REALM,func:"BuyCommodity",args:["1",b,"corn","2","100000","2000"]});
 assert.equal(marketPayment(command),100000n);
 assert.throws(()=>marketCall(a,WORLD_V01_REALM,command));
 assert.throws(()=>marketCall(a,MARKET_V01_REALM,{action:"MarketDeliverCommodity",args:[]}));
 assert.throws(()=>marketCommand({...command,args:[1,b,"corn",2,100000,"2000"]}));
 assert.throws(()=>marketCommand({...command,args:[1,b,'corn");panic("x")',2,"100000","2000"]}));
 assert.throws(()=>marketCommand({action:"ConvertCoinV01",args:[1000,"100001","1","0"]}));
 assert.equal(marketCall(a,GROW_REALM,{action:"ApproveMarket",args:[actor,"0"]}).messages[0].value.func,"Approve");
});
test("quote validation binds all terms including expiry",()=>{
 assert.equal(validateMarketQuote(command,raw("v1|1|OPEN|"+b+"|corn|2|100000|2000"),1000).action,"BuyCommodity");
 assert.throws(()=>validateMarketQuote(command,raw("v1|1|OPEN|"+b+"|corn|3|100000|2000"),1000));
 assert.throws(()=>validateMarketQuote(command,raw("v1|1|OPEN|"+b+"|corn|2|100000|2000"),2000));
});
test("candidate adapter fails closed before wallet access",async()=>{
 const api=createMarketV01Adapter({wallet:{connect:()=>{throw Error("must not connect")}}});
 assert.equal(api.available,false);await assert.rejects(api.connect(),/not verified/);
});
test("manual confirmed allowance and pending journal prevent repeated writes",async()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 let allowance=0n,writes=[],hash="AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
 const rpc={status:async()=>({chainId:"onyx-1",height:10}),queryRealm:async(_realm,method)=>{
  if(method==="MarketActor")return raw(actor);
  if(method==="Listing")return raw("v1|1|OPEN|"+b+"|corn|2|100000|2000");
  if(method==="BalanceOf")return "(1000000 int64)";
  if(method==="Allowance")return "("+allowance+" int64)";
  throw Error("unexpected read");
 },transaction:async()=>({hash,status:"confirmed",height:11})};
 const wallet={connect:async()=>a,supportsBeforeRequest:true,submit:async(_a,realm,c,hooks)=>{hooks.beforeRequest();writes.push([realm,c]);return hash;}};
 const api=createMarketV01Adapter({rpc,wallet,storage,enabled:true,verifiedActor:actor,now:()=>1000});
 const scope=await api.connect();
 await assert.rejects(api.submit(scope,command,true),/allowance/);
 await api.approve(scope,command,true);
 await assert.rejects(api.submit(scope,command,true),/approval/);
 await api.receipt(scope,hash);allowance=100000n;
 await api.submit(scope,command,true);assert.equal(writes.length,2);
 assert.equal(writes[0][0],GROW_REALM);assert.equal(writes[1][0],MARKET_V01_REALM);
});
