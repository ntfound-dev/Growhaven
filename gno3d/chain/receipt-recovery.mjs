// Read-only transaction correlation, using the published TM2 Tx and Gno MsgCall
// protobuf field numbers. No keys, signing, or broadcasting.
const utf8=new TextDecoder("utf-8",{fatal:true});
function fields(bytes){
 const out=new Map();let i=0;
 function varint(){let n=0n;for(let j=0;j<10&&i<bytes.length;j++){const b=bytes[i++];n|=BigInt(b&127)<<BigInt(7*j);if(!(b&128))return n;}throw Error("Invalid protobuf");}
 while(i<bytes.length){const key=varint(),tag=Number(key>>3n),wire=Number(key&7n);if(!tag||tag>536870911)throw Error("Invalid tag");let value;
  if(wire===0)value=varint();else if(wire===2){const n=Number(varint());if(!Number.isSafeInteger(n)||n<0||i+n>bytes.length)throw Error("Invalid length");value=bytes.subarray(i,i+n);i+=n;}
  else if(wire===1||wire===5){const n=wire===1?8:4;if(i+n>bytes.length)throw Error("Truncated field");i+=n;continue;}else throw Error("Unsupported wire type");
  const a=out.get(tag)??[];a.push(value);out.set(tag,a);
 }
 return out;
}
const one=(f,k)=>{const a=f.get(k)??[];if(a.length!==1||!(a[0] instanceof Uint8Array))throw Error("Invalid field");return a[0];};
const str=(f,k,optional=false)=>optional&&!f.has(k)?"":utf8.decode(one(f,k));
export function matchesFarmMemo(bytes,memo,expected){
 try{
  if(typeof memo!=="string"||!/^GH:[0-9a-f]{32}$/.test(memo)||expected?.type!=="/vm.m_call"||!(bytes instanceof Uint8Array)||bytes.length>262144)return false;
  const tx=fields(bytes);if(str(tx,4)!==memo||(tx.get(1)??[]).length!==1||(tx.get(3)??[]).length!==1)return false;
  const any=fields(one(tx,1));if(str(any,1)!=="/vm.m_call")return false;
  const call=fields(one(any,2)),v=expected.value;
  if(str(call,1)!==v.caller||str(call,2,true)!==(v.send??"")||str(call,4)!==v.pkg_path||str(call,5)!==v.func)return false;
  const args=(call.get(6)??[]).map(x=>utf8.decode(x));
  return JSON.stringify(args)===JSON.stringify(v.args??[]);
 }catch{return false;}
}
export function requestMemo(cryptoApi=globalThis.crypto){
 if(!cryptoApi?.getRandomValues)throw Error("Secure request correlation unavailable");
 return "GH:"+Array.from(cryptoApi.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
}
export async function waitForWalletHash(walletPromise,scan,{interval=1500,signal}={}){
 // The wallet is invoked exactly once. A block match may resolve first.
 // Failed reads are never treated as failed transactions or retried writes.
 let stopped=false,timer=null,wake=null;
 const pause=()=>new Promise(resolve=>{wake=resolve;timer=setTimeout(resolve,interval);});
 const search=(async()=>{while(!stopped&&!signal?.aborted){try{const hash=await scan();if(hash&&!stopped)return hash;}catch{/* RPC temporarily unavailable */}if(!stopped&&!signal?.aborted)await pause();}return new Promise(()=>{});})();
 try{return await Promise.race([walletPromise,search]);}finally{stopped=true;clearTimeout(timer);wake?.();}
}
