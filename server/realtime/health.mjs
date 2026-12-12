// Cached, coalesced, loopback-only readiness probe. No keys or secrets leave the server.
export function createLocalHealth({store,moderationStore,clock=Date.now,timeout=1000,cacheMs=2000}){
 let pending=null,last=false,checkedAt=-Infinity;
 return async function check(){
  if(clock()-checkedAt<cacheMs)return last;
  if(!pending){
   const task=Promise.all([store,moderationStore].filter(Boolean).map(probe=>Promise.resolve().then(()=>probe(["PING"])))).then(values=>values.every(v=>v==="PONG"),()=>false);
   pending=task;
   void task.then(result=>{last=result;checkedAt=clock();if(pending===task)pending=null;});
  }
  let timer;
  try{return await Promise.race([pending,new Promise(resolve=>{timer=setTimeout(()=>resolve(false),timeout);})]);}
  finally{clearTimeout(timer);}
 };
}
