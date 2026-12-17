import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
// Only the wallet/RPC boundary is replaced. Use the actual built page and controller.
const fixture=`
export function createStellarBrowserWallet(){
 let account=null,p=null,pending=null,mutation=null;
 const actor='G'+'A'.repeat(55);
 return {account:()=>account,pending:()=>pending,connect:async()=>account=actor,disconnect:()=>{account=null;},
 read:async(op,args)=>{if(op==='username_available')return true;if(op==='player')return p;throw Error('Unexpected read '+op);},
 submit:async(op,args,{confirm,maxFeeStroops})=>{
   if(pending)throw Error('Previous pending');
   if(maxFeeStroops!==50000000n)throw Error('Wrong fee cap');
   if(!await confirm({feeStroops:200n}))throw Error('Transaction cancelled');
   mutation={op,args};pending={hash:'a'.repeat(64),operation:op};return pending;
 },
 receipt:async()=>{
   if(window.holdReceipt){window.holdReceipt=false;return {...pending,status:'pending'};}
   const {op,args}=mutation;
   if(op==='create_character')p={username:args[0],role:['Unselected'],starter:['Unclaimed'],coin:0,inventory:{}};
   else if(op==='start_profession')p={...p,role:['Selected',[args[0]]],starter:['Claimed',{}],coin:20,property_nft:7,inventory:{seed:6}};
   else if(op==='crop_action')p={...p,inventory:{seed:5}};
   else if(op==='animal_action'||op==='start_job')p={...p,inventory:{...p.inventory,testStock:1}};
   else throw Error('Unexpected mutation '+op);
   const r={...pending,status:'SUCCESS'};pending=null;return r;
 }};
}
`;
const root=resolve('dist'),types={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 try{const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/app/assets/stellar-wallet.mjs'){res.setHeader('Content-Type','text/javascript');res.end(fixture);return;}
 const file=resolve(root,'.'+(path.endsWith('/')?path+'index.html':path));
 if(!file.startsWith(root+'/')){res.statusCode=403;res.end();return;}
 res.setHeader('Content-Type',types[extname(file)]??'application/octet-stream');res.end(await readFile(file));}
 catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const origin='http://127.0.0.1:'+server.address().port;
 // Ensure production build includes the real lazy bundle and the network selector.
 assert.ok((await readFile(resolve(root,'app/assets/stellar-wallet.mjs'))).length>1000);
 assert.match(await readFile(resolve(root,'app/index.html'),'utf8'),/href="\.\/stellar\.html"/);
 for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
  for(const [role,action] of [['Farmer','Plant wheat'],['Rancher','Water hen'],['Chef','Bake bread'],['Craftsman','Craft parts']]){
   const page=await browser.newPage({viewport,isMobile:viewport.width<500,hasTouch:viewport.width<500});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/app/stellar.html');
   await page.locator('#stellar-connect').click();
   await page.locator('#stellar-name').fill('demo_'+role.toLowerCase());
   await page.locator('#stellar-create button').click();
   await page.locator('#stellar-confirm button[value=cancel]').click();
   await page.locator('#stellar-create button').click();
   await page.locator('#stellar-confirm button[value=approve]').click();
   await page.locator('[data-role="'+role+'"]').click();
   await page.locator('#stellar-confirm button[value=approve]').click();
   await page.locator('#stellar-work').waitFor({state:'visible'});
   assert.equal(await page.locator('#stellar-role').textContent(),role);
   assert.equal(await page.locator('#stellar-coin').textContent(),'20 Coin');
   await page.evaluate(()=>window.holdReceipt=true);
   await page.getByRole('button',{name:action,exact:true}).click();
   await page.locator('#stellar-confirm button[value=approve]').click();
   await page.locator('#stellar-pending').waitFor({state:'visible'});
   assert.equal(await page.locator('#stellar-work').isVisible(),false);
   await page.locator('#stellar-receipt').click();
   await page.locator('#stellar-work').waitFor({state:'visible'});
   assert.deepEqual(errors,[]);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   console.log('PASS '+viewport.width+' '+role+' enrollment, starter, fee consent, pending, receipt');
   await page.close();
  }
 }
}finally{await browser?.close();server.close();}
