// Test-only persistent RESP2 client, restricted to the disposable CI Redis.
// No production credentials, no network targets supplied by callers.
import {createConnection} from "node:net";
const INCOMPLETE=Symbol("incomplete");
function parse(buffer,offset=0,depth=0){
 if(depth>8)throw Error("Redis reply nesting");
 const end=buffer.indexOf("\r\n",offset);if(end<0)return INCOMPLETE;
 const type=String.fromCharCode(buffer[offset]),line=buffer.toString("utf8",offset+1,end),next=end+2;
 if(type==="+")return [line,next];
 if(type==="-")return [new Error(line),next];
 if(!/^-?\d+$/.test(line))throw Error("Invalid Redis reply");
 const n=Number(line);if(!Number.isSafeInteger(n))throw Error("Invalid Redis number");
 if(type===":")return [n,next];
 if(type==="$"){
  if(n===-1)return [null,next];
  if(n<0||n>1048576)throw Error("Redis bulk limit");
  if(buffer.length<next+n+2)return INCOMPLETE;
  if(buffer.toString("ascii",next+n,next+n+2)!=="\r\n")throw Error("Invalid Redis bulk ending");
  return [buffer.toString("utf8",next,next+n),next+n+2];
 }
 if(type==="*"){
  if(n===-1)return [null,next];
  if(n<0||n>4096)throw Error("Redis array limit");
  const out=[];let cursor=next;
  for(let i=0;i<n;i++){const v=parse(buffer,cursor,depth+1);if(v===INCOMPLETE)return INCOMPLETE;out.push(v[0]);cursor=v[1];}
  return [out,cursor];
 }
 throw Error("Unknown Redis reply");
}
function encode(args){
 const out=[Buffer.from("*"+args.length+"\r\n")];
 for(const arg of args){const b=Buffer.from(String(arg));out.push(Buffer.from("$"+b.length+"\r\n"),b,Buffer.from("\r\n"));}
 return Buffer.concat(out);
}
export async function openLocalRedis(){
 const socket=createConnection({host:"127.0.0.1",port:6379});socket.setNoDelay(true);
 let buffer=Buffer.alloc(0),closed=false;const queue=[];
 function fail(error){
  if(closed)return;closed=true;socket.destroy();
  while(queue.length){const q=queue.shift();clearTimeout(q.timer);q.reject(error);}
 }
 socket.on("error",fail);socket.on("close",()=>fail(Error("Local Redis closed")));
 socket.on("data",chunk=>{
  try{
   buffer=Buffer.concat([buffer,chunk]);if(buffer.length>8388608)throw Error("Redis response buffer limit");
   while(buffer.length){const v=parse(buffer);if(v===INCOMPLETE)break;buffer=buffer.subarray(v[1]);const q=queue.shift();if(!q)throw Error("Unexpected Redis reply");clearTimeout(q.timer);if(v[0] instanceof Error)q.reject(v[0]);else q.resolve(v[0]);}
  }catch(e){fail(e);}
 });
 await new Promise((resolve,reject)=>{socket.once("connect",resolve);socket.once("error",reject);});
 function command(args){
  if(closed||queue.length>=128)return Promise.reject(Error("Local Redis unavailable or busy"));
  return new Promise((resolve,reject)=>{const timer=setTimeout(()=>fail(Error("Local Redis command timeout")),5000);queue.push({resolve,reject,timer});socket.write(encode(args));});
 }
 return {command,close:()=>fail(Error("Local Redis client closed"))};
}
