import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from 'playwright';
const projectId=process.env.REOWN_PROJECT_ID;
assert.match(projectId??'',/^[a-f0-9]{32}$/i,'Reown public project ID required');
const origin='http://127.0.0.1:5173',address='g1fnakf9vrd6uqn8qdmp88yam4p0ngy572answ9f';
const server=spawn('npm',['run','dev','--prefix','packages/wallet'],{stdio:'inherit',detached:true});
const game=spawn('npm',['run','dev'],{stdio:'inherit',detached:true,env:{...process.env,GROWHAVEN_SERVE_DIST:'1',PORT:'4173'}});
let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch(origin+'/tools/tests/wallet/fixture.html')).ok)break;}catch{}await sleep(250);}
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
  const mobile=viewport.width<500,context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile});
  try{
   await context.addInitScript(owner=>{
    window.calls=[];window.events={};window.approved=false;
    const ok=(type,data)=>({code:0,status:'success',type,message:'Test extension response',data});
    window.adena={
     AddEstablish:async(name,chain)=>{window.calls.push(['AddEstablish',name,chain]);window.approved=true;return ok('CONNECTION_SUCCESS',{});},
     GetNetwork:async()=>ok('GET_NETWORK',{chainId:'onyx-1'}),
     GetAccount:async()=>{window.calls.push(['GetAccount']);return window.approved?ok('GET_ACCOUNT',{chainId:'onyx-1',address:owner,coins:'1000000ugnot',accountNumber:'0',sequence:'0',status:'ACTIVE'}):{code:4000,status:'failure',type:'NOT_CONNECTED'};},
     On:(event,callback)=>(window.events[event]??=[]).push(callback),
     SignArbitrary:()=>{window.calls.push(['SignArbitrary']);throw Error('Signing forbidden');},
     SignTx:()=>{window.calls.push(['SignTx']);throw Error('Signing forbidden');},
     DoContract:()=>{window.calls.push(['DoContract']);throw Error('Writing forbidden');}
    };
   },address);
   const page=await context.newPage();
   await page.goto(origin+'/tools/tests/wallet/fixture.html');
   await page.waitForFunction(()=>typeof window.setup==='function');
   await page.evaluate(id=>window.setup(id),projectId);
   await page.locator('#connect').click();
   await page.locator('w3m-modal').waitFor({state:'visible',timeout:30000});
   await page.getByText('Adena',{exact:true}).first().click();
   await page.waitForFunction(owner=>window.walletFixture.account()==='gno:onyx-1:'+owner,address,{timeout:30000});
   const scope=await page.evaluate(()=>window.walletFixture.resume());
   assert.equal(scope.account,address);assert.equal(scope.chainId,'onyx-1');
   const calls=await page.evaluate(()=>window.calls);
   assert.deepEqual(calls.filter(c=>c[0]==='AddEstablish'),[['AddEstablish','Growhaven','onyx-1']]);
   assert.equal(calls.filter(c=>['SignArbitrary','SignTx','DoContract'].includes(c[0])).length,0);
   await page.evaluate(()=>window.events.changedAccount.forEach(fn=>fn('changed')));
   await page.waitForFunction(()=>!window.walletFixture.account());
   await assert.rejects(page.evaluate(()=>window.walletFixture.resume()),/Connect Adena/);
   console.log('PASS Growhaven AppKit modal and native read-only handoff',mobile?'mobile':'desktop');
   if(mobile){
    const gamePage=await context.newPage();
    await context.route('https://rpc.onyx.testnets.gno.land/**',async route=>{
     const url=new URL(route.request().url());let result;
     if(url.pathname==='/status')result={node_info:{network:'onyx-1'},sync_info:{catching_up:false,latest_block_height:'1749836'}};
     else if(url.pathname==='/abci_query'){
      const expr=Buffer.from(url.searchParams.get('data').slice(2),'hex').toString('utf8'),method=expr.match(/\.([A-Za-z]+)\(/)?.[1];
      const value=method==='StarterPropertyID'?'(0 int)':'("'+(method==='CharacterProfile'?'uncreated':'unclaimed')+'" string)';
      result={response:{ResponseBase:{Error:null,Data:Buffer.from(value).toString('base64')}}};
     }else throw Error('Unexpected RPC '+url.pathname);
     await route.fulfill({json:{result},headers:{'access-control-allow-origin':'*'}});
    });
    await gamePage.goto('http://127.0.0.1:4173/app/?release=v013#account-setup');
    await gamePage.locator('#appkit-connect:not(:disabled)').waitFor({state:'visible',timeout:30000});
    await gamePage.locator('#appkit-connect').click();
    await gamePage.locator('w3m-modal').waitFor({state:'visible',timeout:30000});
    await gamePage.getByText('Adena',{exact:true}).first().click();
    await gamePage.locator('#create').waitFor({state:'visible',timeout:30000});
    const actualCalls=await gamePage.evaluate(()=>window.calls);
    assert.equal(actualCalls.filter(c=>c[0]==='AddEstablish').length,1);
    assert.equal(actualCalls.filter(c=>['SignArbitrary','SignTx','DoContract'].includes(c[0])).length,0);
    console.log('PASS production onboarding AppKit mobile handoff');
   }
  }finally{await context.close();}
 }
}finally{await browser?.close();try{process.kill(-server.pid,'SIGTERM');}catch{}try{process.kill(-game.pid,'SIGTERM');}catch{}}
