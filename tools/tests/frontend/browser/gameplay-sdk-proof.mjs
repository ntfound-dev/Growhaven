import {chromium} from "playwright";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
const bundle=await readFile(process.argv[2]);
const server=createServer((req,res)=>{
 if(req.url==="/sdk.mjs"){res.setHeader("Content-Type","text/javascript");res.end(bundle);}
 else {res.setHeader("Content-Type","text/html");res.end("<!doctype html><title>Session SDK proof</title>");}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage();
 await page.goto("http://127.0.0.1:"+server.address().port);
 const result=await page.evaluate(async()=>{
  const sdk=await import("/sdk.mjs");
  const wallet=await sdk.GnoWallet.createRandom({addressPrefix:"g"});
  const address=await wallet.getAddress();
  const key=await wallet.getSigner().getPublicKey();
  const wrapped=sdk.secp256k1PubKeyToAny(key);
  const bytes=sdk.MsgCall.encode({caller:address,pkg_path:"gno.land/r/demo/counter",func:"Increment",args:[],send:"",max_deposit:""}).finish();
  const tx={messages:[{type_url:"/vm.m_call",value:bytes}],fee:{gas_wanted:100000n,gas_fee:"1000ugnot"},memo:"",signatures:[{pub_key:wrapped,signature:new Uint8Array(),session_addr:address}]};
  const decoded=sdk.Tx.decode(sdk.Tx.encode(tx).finish());
  return {address,publicLength:key.length,wrappedType:wrapped.type_url,sessionAddress:decoded.signatures[0].session_addr,adapter:typeof sdk.createGameplaySession,crypto:!!globalThis.crypto?.subtle};
 });
 assert.match(result.address,/^g1[0-9a-z]{38}$/);assert.equal(result.publicLength,33);assert.equal(result.wrappedType,"/tm.PubKeySecp256k1");assert.equal(result.sessionAddress,result.address);assert.equal(result.adapter,"function");assert.ok(result.crypto);
 console.log("PASS: same-origin browser SDK loads, creates disposable key and encodes session_addr. No wallet or chain writes.");
}finally{await browser?.close();server.close();}
