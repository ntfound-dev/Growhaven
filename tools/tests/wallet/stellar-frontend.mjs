import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
import {stellarChatMessage} from '../../../app/chain/stellar-chat-message.mjs';
// Only the wallet/RPC boundary is replaced. Use the actual built page and controller.
const fixture=`
export async function readPublicOrders(){return {ledger:1,records:[]};}
export function createStellarBrowserWallet(){
 let account=null,p=null,pending=null,mutation=null,wardrobe={items:{31:'founderJacket',32:'founderBadge'},equipped:{2:31},pack_mask:0};
 const actor='G'+'A'.repeat(55);
 return {account:()=>account,pending:()=>pending,connect:async()=>account=actor,
 resume:async expected=>{
  if(expected!==actor)throw Error('Account changed');
  p=JSON.parse(sessionStorage.getItem('fixture-profile'));
  return account=actor;
 },signChat:async fields=>{
  if(!account||fields?.account!==account)throw Error('Connect your wallet first');
  window.chatSigned=fields;window.chatSignCount=(window.chatSignCount??0)+1;
  return 'f'.repeat(128);
 },disconnect:()=>{account=null;},
 marketPage:async(kind,before)=>({kind,total:14,next:before?null:3,records:[{id:before?2:14,buyer:'G'+'B'.repeat(55),seller:['None'],item:'wheat',quantity:2,reward:5,deadline:Math.floor(Date.now()/1000)+600,status:['Open'],workshop:false}],missing:1,ledger:1000}),
 discoverTrades:async()=>({records:[{id:4,buyer:'G'+'B'.repeat(55),seller:['None'],item:'wheat',quantity:2,reward:5,deadline:Math.floor(Date.now()/1000)+600,status:['Open'],workshop:false}],startLedger:280,latestLedger:1000,truncated:false,skipped:0}),
 read:async(op,args)=>{if(op==='username_available')return true;if(op==='player'){if(window.testUnfunded)throw Error('Account not found');if(window.staleProfile){window.staleProfile=false;return null;}return p;}if(op==='npc_quote')return args[0]==='seed'?[4,0]:[7,6];if(op==='conversion_enabled'||op==='paid_checkout_enabled')return false;if(['stake_custody','stake_position','pack_treasury'].includes(op))return null;if(op==='conversion_state')return {available:0n,funded:0n,paid:0n,coin_spent:0n};if(op==='recipe_terms')return {seconds:45n,inputs:[{item:'seed',quantity:2}]};if(op==='equipment_recipe')return {seconds:60n,inputs:[{item:'wood',quantity:2}]};if(op==='daily_request')return {day:21000n,item:'wheat',price:2,completed:1,traded:false,registered:false};if(op==='leaderboard')return [{owner:actor,player_id:1,points:20n}];if(op==='rank_position')return {position:1,points:20n,participants:1};if(op==='referral')return {id:1,parent:0,invited:1,qualified_at:0n};if(op==='referral_history')return {total:1,next:0,children:[{id:2,qualified_at:0n}]};if(op==='wardrobe')return wardrobe;if(op==='asset')return {class:['Tool'],kind:'hoe',transferable:true,grade:0};if(op==='owner_of')return 'G'+'B'.repeat(55);if(op==='nft_listing')return {seller:'G'+'B'.repeat(55),price:4,nonce:2,deadline:Math.floor(Date.now()/1000)+600};if(op==='order')return {id:args[0],buyer:'G'+'B'.repeat(55),seller:['None'],item:'wheat',quantity:2,reward:5,deadline:Math.floor(Date.now()/1000)+600,status:['Open'],workshop:false};throw Error('Unexpected read '+op);},
 submit:async(op,args,{confirm,maxFeeStroops})=>{
   if(pending)throw Error('Previous pending');
   if(maxFeeStroops!==50000000n)throw Error('Wrong fee cap');
   if(!await confirm({feeStroops:200n}))throw Error('Transaction cancelled');
   mutation={op,args};pending={hash:'a'.repeat(64),operation:op};return pending;
 },
 receipt:async()=>{
   if(window.holdReceipt){window.holdReceipt=false;return {...pending,status:'pending'};}
   const {op,args}=mutation;
   if(op==='create_character')p={username:args[0],gender:[args[1]],role:['Unselected'],starter:['Unclaimed'],coin:0,inventory:{}};
   else if(op==='start_profession')p={...p,role:['Selected',[args[0]]],starter:['Claimed',{}],coin:20,accepted_orders:0,property_nft:7,character_nft:6,facility_slots:3,warehouse:24,order_reserved:2,barter_locked:1,tool_nfts:{},inventory:{seed:6},animals:args[0]==='Rancher'?{0:{kind:'hen',health:100},1:{kind:'cow',health:100}}:{},animal_nfts:args[0]==='Rancher'?{0:11,1:12}:{},apiary:args[0]==='Rancher'?{water:4,hives:{15:21,17:0},colonies:{21:{hive:15,health:100,population:1000,hunger:20,thirst:20,ready:0},22:{hive:0,ready:0}}}:{}};
   else if(op==='unequip_cosmetic'){delete wardrobe.equipped[args[0]];}
   else if(op==='equip_cosmetic'){wardrobe.equipped[args[0]===31?2:5]=args[0];}
   else if(op==='crop_action')p={...p,inventory:{seed:5},crop:['Active',{item:'wheat',started:Math.floor(Date.now()/1000),ready:Math.floor(Date.now()/1000)+45,watered:false}]};
   else if(op==='animal_action'||op==='start_job')p={...p,inventory:{...p.inventory,testStock:1}};
   else throw Error('Unexpected mutation '+op);
   sessionStorage.setItem('fixture-profile',JSON.stringify(p));
   const r={...pending,status:'SUCCESS'};pending=null;if(op==='create_character'&&window.delayProfileAfterCreate){window.delayProfileAfterCreate=false;window.staleProfile=true;}return r;
 }};
}
`;
const root=resolve('dist'),types={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'};
const chatNonce='c'.repeat(64);let chatVerified=false,lastChat=null;
async function readBody(req){const chunks=[];for await(const chunk of req)chunks.push(chunk);return Buffer.concat(chunks).toString('utf8');}
const server=createServer(async(req,res)=>{
 try{const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/api/stellar-presence'){
  const origin='http://'+req.headers.host,body=JSON.parse(await readBody(req)||'{}');
  res.setHeader('Content-Type','application/json');
  if(body.op==='chat-begin'){res.end(JSON.stringify({nonce:chatNonce,message:stellarChatMessage({origin,role:body.role,account:body.account,nonce:chatNonce})}));return;}
  if(body.op==='chat-finish'){chatVerified=body.signature==='f'.repeat(128);res.end(JSON.stringify({label:'Key '+'e'.repeat(16)}));return;}
  if(body.op==='leave'){chatVerified=false;res.end(JSON.stringify({state:'left'}));return;}
  if(body.chat){if(!chatVerified){res.end(JSON.stringify({state:'ok',visitors:[{id:'b'.repeat(64),x:1,z:2}],chatEnabled:true,chatRejected:true}));return;}lastChat=body.chat;}
  res.end(JSON.stringify({state:'ok',visitors:[{id:'b'.repeat(64),x:1,z:2,...(lastChat?{chat:[Date.now(),'Key eeeeeeeeeeeeeeee: '+lastChat]}:{})}],chatEnabled:true,chatRejected:false}));return;
 }
 if(path==='/app/assets/stellar-wallet.mjs'){res.setHeader('Content-Type','text/javascript');res.end(fixture);return;}
 const file=resolve(root,'.'+(path.endsWith('/')?path+'index.html':path));
 if(!file.startsWith(root+'/')){res.statusCode=403;res.end();return;}
 res.setHeader('Content-Type',types[extname(file)]??'application/octet-stream');res.end(await readFile(file));}
 catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const origin='http://127.0.0.1:'+server.address().port;
 // Ensure production build includes the real lazy bundle and the network selector.
 assert.ok((await readFile(resolve(root,'app/assets/stellar-wallet.mjs'))).length>1000);
 assert.match(await readFile(resolve(root,'app/index.html'),'utf8'),/data-network-choice="stellar"/);
 // Funding is opt-in. A failed RPC read alone must not open registration or trigger Friendbot.
 const fundingPage=await browser.newPage({viewport:{width:390,height:844}});
 await fundingPage.addInitScript(()=>{window.testUnfunded=true;});
 let fundingRequests=0,missingAccount=false;
 await fundingPage.route('https://horizon-testnet.stellar.org/accounts/**',route=>route.fulfill({status:missingAccount?404:503,contentType:'application/problem+json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({status:missingAccount?404:503,type:missingAccount?'https://stellar.org/horizon-errors/not_found':'https://stellar.org/horizon-errors/server_error'})}));
 await fundingPage.route('https://friendbot.stellar.org/**',async route=>{
   fundingRequests++;
   await fundingPage.evaluate(()=>{window.testUnfunded=false;});
   await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{}'});
 });
 await fundingPage.goto(origin+'/app/?network=stellar#account-setup');
 await fundingPage.locator('#connect').click();
 await fundingPage.getByText('Could not complete the request.',{exact:false}).waitFor();
 assert.equal(await fundingPage.locator('#stellar-funding').isVisible(),false);
 assert.equal(await fundingPage.locator('#create').isVisible(),false);
 assert.equal(fundingRequests,0);
 missingAccount=true;
 await fundingPage.locator('#stellar-wallet-settings summary').click();
 await fundingPage.locator('#stellar-refresh').click();
 await fundingPage.locator('#stellar-funding').waitFor({state:'visible'});
 assert.equal(fundingRequests,0);
 assert.equal(await fundingPage.locator('#create').isVisible(),false);
 await fundingPage.locator('#stellar-fund').click();
 await fundingPage.locator('#create').waitFor({state:'visible'});
 assert.equal(fundingRequests,1);
 assert.equal(await fundingPage.locator('#stellar-funding').isVisible(),false);
 await fundingPage.close();
 console.log('PASS explicit testnet activation, RPC error isolation and confirmed registration readiness');
 for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
  const networkPage=await browser.newPage({viewport,reducedMotion:'reduce'});
  await networkPage.goto(origin+'/app/');
  await networkPage.locator('[data-menu-dialog=menu-network]').click();
  const picker=networkPage.locator('#menu-network');
  await picker.waitFor({state:'visible'});
  assert.equal(await picker.locator('.network-picker-option').count(),2);
  assert.equal(await picker.locator('[data-current-network=true]').count(),1);
  const rows=await picker.locator('.network-picker-option').evaluateAll(es=>es.map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,decoration:getComputedStyle(e).textDecorationLine})));
  assert.ok(Math.abs(rows[0].w-rows[1].w)<2&&rows.every(r=>r.h>=70&&r.decoration==='none'));
  await picker.locator('.network-picker-close').click();
  await picker.waitFor({state:'hidden'});
  await networkPage.locator('[data-menu-dialog=menu-network]').click();
  await picker.locator('[data-network-choice=stellar]').click();
  await networkPage.waitForURL(url=>url.searchParams.get('network')==='stellar'&&!url.hash);
  await networkPage.locator('#main-menu').waitFor({state:'visible'});
  assert.equal(await networkPage.locator('[data-network-label]').textContent(),'Stellar Testnet');
  assert.equal(await networkPage.locator('#menu-village').getAttribute('href'),'./village.html?realm=v013&network=stellar');
  assert.equal(await networkPage.locator('[data-dock=home]').getAttribute('href'),'./?network=stellar');
  await networkPage.locator('[data-menu-dialog=menu-network]').click();
  assert.equal(await picker.locator('[data-current-network=true]').getAttribute('data-network-choice'),'stellar');
  await picker.locator('[data-network-choice=gno]').click();
  await networkPage.waitForURL(url=>url.pathname.endsWith('/app/')&&!url.searchParams.has('network')&&!url.hash);
  assert.equal(await networkPage.locator('[data-network-label]').textContent(),'Onyx Testnet');
  await networkPage.locator('[data-menu-dialog=menu-network]').click();
  await picker.locator('[data-network-choice=stellar]').click();
  await networkPage.waitForURL(url=>url.searchParams.get('network')==='stellar'&&!url.hash);
  await networkPage.locator('#menu-play').click();
  await networkPage.waitForURL(url=>url.searchParams.get('network')==='stellar'&&url.hash==='#account-setup');
  await networkPage.locator('#connect').waitFor({state:'visible'});
  assert.equal(await networkPage.locator('#account-setup .wallet-emblem').count(),1);
  assert.equal(await networkPage.locator('.stellar-story').count(),0);
  await networkPage.close();
  for(const [role,action] of [['Farmer','Plant wheat'],['Rancher','Water hen'],['Chef','Bake bread'],['Craftsman','Craft parts']]){
   const page=await browser.newPage({viewport,isMobile:viewport.width<500,hasTouch:viewport.width<500});
   const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Browser error:',e.message);});page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log('Browser:',m.text());});
   await page.goto(origin+'/app/?network=stellar#account-setup');
   await page.locator('#connect').waitFor({state:'visible'});
   assert.doesNotMatch(await page.locator('#account-setup').innerText(),/Onyx|isolated testnet lab|protocol 30/i);
   assert.equal(await page.locator('#account-setup .wallet-emblem').count(),1);
   assert.equal(await page.locator('.farm-view #character-stage').count(),1);
   await page.locator('#connect').click();
   assert.equal(await page.locator('#stellar-wallet-settings').getAttribute('open'),null);
   assert.equal(await page.locator('#stellar-refresh').isVisible(),false);
   assert.equal(await page.locator('#referral-code').isVisible(),false);
   await page.locator('#username').fill('Test 1');
   assert.equal(await page.locator('#username').getAttribute('aria-invalid'),'true');
   await page.locator('#create button[type=submit]').click();
   assert.equal(await page.locator('#stellar-confirm[open]').count(),0);
   await page.locator('#username').fill('demo_'+role.toLowerCase());
   assert.equal(await page.locator('#username').getAttribute('aria-invalid'),'false');
   assert.equal(await page.locator('#character-stage').isVisible(),true);
   assert.equal(await page.locator('#character-preview-name').textContent(),'demo_'+role.toLowerCase());
   await page.locator('input[name=gender][value=male]').check();
   assert.equal(await page.locator('input[name=gender][value=male]').isChecked(),true);
   await page.locator('#create button[type=submit]').click();
   await page.locator('#stellar-confirm button[value=cancel]').click();
   if(viewport.width<500&&role==='Farmer')await page.evaluate(()=>{window.holdReceipt=true;window.delayProfileAfterCreate=true;});
   await page.locator('#create button[type=submit]').click();
   await page.locator('#stellar-confirm button[value=approve]').click();
   if(viewport.width<500&&role==='Farmer'){
    await page.locator('#stellar-pending').waitFor({state:'visible'});
    assert.equal(await page.locator('#create').isVisible(),false);
    await page.locator('#profession').waitFor({state:'visible',timeout:25000});
    assert.equal(await page.locator('#stellar-pending').isVisible(),false);
    console.log('PASS delayed character confirmation and stale profile recover without reload');
   }
   await page.locator('[data-role="'+role+'"]').click();
   assert.equal(await page.locator('#profession-detail-title').textContent(),role);
   assert.equal(await page.locator('[data-role="'+role+'"]').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('#stellar-confirm[open]').count(),0);
   if(viewport.width<500&&role==='Farmer')await page.evaluate(()=>window.holdReceipt=true);
   await page.locator('#choose-role').click();
   await page.locator('#stellar-confirm button[value=approve]').click();
   const farm=role==='Farmer'||role==='Rancher';
   const expected={Farmer:'starter',Rancher:'rancher',Chef:'chef',Craftsman:'craftsman'}[role];
   await page.waitForURL(url=>url.pathname.endsWith(farm?'/play.html':'/village.html')&&
     url.searchParams.get('network')==='stellar'&&url.searchParams.get(farm?'workspace':'estate')===expected);
   await page.locator(farm?'#entry-screen':'#village-loading').waitFor({state:'hidden',timeout:90000});
   await page.locator('canvas').first().waitFor({state:'attached'});
   assert.equal(await page.locator('#stellar-estate,#stellar-game-menu').count(),0);
   const modules=await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname));
   assert.ok(modules.includes(farm?'/app/pages/game.mjs':'/app/pages/village.mjs'));
   assert.ok(!modules.includes('/app/world/stellar-estate.mjs'));
   assert.deepEqual(await page.locator('.session-duration option').evaluateAll(o=>o.map(n=>n.value)),['20','30','60']);
   assert.deepEqual(errors,[]);
   console.log('PASS '+viewport.width+' '+role+' onboarding, starter and shared scene');
   await page.close();
  }
 }
 {
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Browser error:',e.message);});
  await page.addInitScript(()=>{
   sessionStorage.setItem('growhaven:stellar:connected','G'+'A'.repeat(55));
   sessionStorage.setItem('fixture-profile',JSON.stringify({username:'demo_chef_01',gender:['Female'],role:['Selected',['Chef']],starter:['Claimed',{}],coin:20,property_nft:7,character_nft:6,facility_slots:3,warehouse:24,inventory:{}}));
  });
  await page.goto(origin+'/app/village.html?network=stellar&realm=v013');
  await page.locator('#village-loading').waitFor({state:'hidden',timeout:90000});
  await page.locator('#village-menu-toggle').click();
  await page.locator('#village-menu-community-open').click();
  const community=page.locator('.community-tools');if(!await community.evaluate(e=>e.open))await community.locator(':scope > summary').click();
  await page.locator('#presence-status').getByText('Public Village',{exact:false}).waitFor({timeout:45000});
  await page.locator('.local-chat').waitFor({state:'visible',timeout:45000});
  await page.getByRole('button',{name:'Verify chat',exact:true}).waitFor({state:'visible'});
  await page.getByRole('button',{name:'Verify chat',exact:true}).click();
  await page.locator('.local-chat [role=status]').getByText('Verified. Send your message when ready.').waitFor({timeout:15000});
  await page.getByRole('button',{name:'Say',exact:true}).waitFor({state:'visible',timeout:10000});
  assert.equal(await page.evaluate(()=>window.chatSignCount),1);
  assert.equal(await page.evaluate(()=>window.chatSigned?.role),'Village');
  await page.locator('.local-chat input[aria-label="Local chat"]').fill('Hello from Stellar');
  await page.getByRole('button',{name:'Say',exact:true}).click();
  await page.locator('.local-chat [role=status]').getByText('Queued for local chat').waitFor({timeout:5000});
  assert.deepEqual(errors,[]);
  console.log('PASS Stellar Public Village Verify chat signs with the connected wallet and queues a message');
  await page.close();
 }
}finally{await browser?.close();server.close();}
