// Local development only. The production API keeps its HTTPS and source checks.
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {randomBytes} from "node:crypto";
import {createPresenceHandler} from "../../../api/village-presence.mjs";

const exec=promisify(execFile);
const redis=async command=>{
 const {stdout}=await exec("redis-cli",["-h","127.0.0.1","-p","6379","--json",...command.map(String)],{timeout:4000,maxBuffer:1048576});
 return JSON.parse(stdout);
};

export function createLocalApi({store=redis}={}){
 const handler=createPresenceHandler({
  env:{VERCEL_ENV:"preview",PRESENCE_RATE_SECRET:randomBytes(32).toString("hex")},
  makeStore:()=>store,
  getSource:req=>req.socket.remoteAddress,
  // No public RPC or simulated estate permission in the local HTTP harness.
  checkEstate:async()=>false
 });
 return async (req,res)=>{
  if(req.url?.split("?")[0]!=="/api/village-presence")return false;
  const host=req.headers.host;
  const port=req.socket.localPort;
  const origin="http://"+host;
  res.status=function(code){this.statusCode=code;return this;};
  res.json=function(value){this.setHeader("Content-Type","application/json");this.end(JSON.stringify(value));};
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  if(!["localhost:"+port,"127.0.0.1:"+port].includes(host)||
     (req.method==="POST"&&req.headers.origin!==origin)){
   res.status(403).json({error:"Local same-origin request required"});return true;
  }
  if(req.method==="POST"){
   let size=0;const chunks=[];
   for await(const chunk of req){
    size+=chunk.length;
    if(size>1024){res.status(413).json({error:"Request too large"});return true;}
    chunks.push(chunk);
   }
   req.body=Buffer.concat(chunks).toString("utf8");
   // Only after validating the real loopback HTTP origin, adapt to the
   // serverless handler's HTTPS-only origin contract.
   req.headers.origin="https://"+host;
  }
  await handler(req,res);
  return true;
 };
}
