import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {createLocalApi} from "../../script/backend/local-api.mjs";

test("local API uses the real handler, rejects foreign origins and oversized bodies",async()=>{
 const commands=[];
 const api=createLocalApi({store:async command=>{commands.push(command);return commands.length===1?1:["ok"];}});
 const server=createServer(async(req,res)=>{try{if(!await api(req,res))res.writeHead(404).end();}catch{res.writeHead(500).end();}});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const origin="http://127.0.0.1:"+server.address().port,url=origin+"/api/village-presence";
 const request=(body,from=origin)=>fetch(url,{method:"POST",headers:{origin:from,"content-type":"application/json"},body});
 try{
  assert.equal((await fetch(url)).status,405);
  assert.equal((await request("{}","http://example.com")).status,403);
  assert.equal((await request("x".repeat(1025))).status,413);
  assert.equal(commands.length,0);
  const response=await request(JSON.stringify({op:"update",token:"a".repeat(64),x:1,z:2}));
  assert.equal(response.status,200);
  assert.equal((await response.json()).state,"ok");
  assert.equal(commands.length,2);
 }finally{
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
 }
});
