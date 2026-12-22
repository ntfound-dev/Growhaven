import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
// Only the wallet/RPC boundary is replaced. Use the actual built page and controller.
const fixture=`
export function createStellarBrowserWallet(){
 let account=null,p=null,pending=null,mutation=null,wardrobe={items:{31:'founderJacket',32:'founderBadge'},equipped:{2:31},pack_mask:0};
 const actor='G'+'A'.repeat(55);
 return {account:()=>account,pending:()=>pending,connect:async()=>account=actor,disconnect:()=>{account=null;},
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
   const r={...pending,status:'SUCCESS'};pending=null;if(op==='create_character'&&window.delayProfileAfterCreate){window.delayProfileAfterCreate=false;window.staleProfile=true;}return r;
 }};
}
`;
const root=resolve('dist'),types={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 try{const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/api/stellar-presence'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({state:'ok',visitors:[{id:'b'.repeat(64),x:1,z:2}]}));return;}
 if(path==='/app/assets/stellar-wallet.mjs'){res.setHeader('Content-Type','text/javascript');res.end(fixture);return;}
 const file=resolve(root,'.'+(path.endsWith('/')?path+'index.html':path));
 if(!file.startsWith(root+'/')){res.statusCode=403;res.end();return;}
 res.setHeader('Content-Type',types[extname(file)]??'application/octet-stream');res.end(await readFile(file));}
 catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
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
   await page.locator('#stellar-work').waitFor({state:'visible',timeout:25000});
   assert.equal(await page.locator('#stellar-role').textContent(),role);
   await page.locator('#stellar-estate[data-scene=ready]').waitFor({timeout:30000});
   assert.equal(await page.locator('#stellar-game-menu').isVisible(),false);
   assert.equal(await page.locator('.shared-game-hud .stat').count(),3);
   assert.equal(await page.locator('.hud-side-right [data-estate-hud]').count(),1);
   assert.equal(await page.locator('.hud-side-left #stellar-location-readout').count(),1);
   assert.equal(await page.locator('#pad .axis').count(),2);
   assert.equal(await page.locator('#pad #knob').count(),1);
   assert.equal(await page.locator('#stellar-estate canvas').getAttribute('data-world-visuals'),'shared');
   assert.equal(await page.locator('#stellar-facilities').isVisible(),false);
   assert.equal(await page.locator('#stellar-order').isVisible(),false);
   const menu=async id=>{if(!await page.locator('#stellar-game-menu').isVisible())await page.locator('#stellar-hud-menu').click();await page.locator('[data-game-menu='+id+']').click();};
   const closeMenu=async()=>{if(await page.locator('#stellar-game-menu').isVisible())await page.locator('#stellar-close-menu').click();};
   await menu('economy');
   await page.locator('#stellar-settlement summary').click();await page.getByRole('button',{name:'Check availability'}).click();await page.locator('[data-settlement-status]').getByText('Token features are not available yet.',{exact:false}).waitFor();await page.locator('#stellar-settlement summary').click();
   await menu('facilities');
   const panel=page.locator('#stellar-facilities');
   await panel.locator('[data-facility=market]').click();await panel.getByRole('button',{name:'Buy from NPC',exact:true}).click();const npcItem=panel.getByRole('combobox',{name:'Item',exact:true});await npcItem.waitFor({state:'visible'});assert.equal(await npcItem.inputValue(),'seed');assert.equal(await npcItem.locator('option[value="cornSeed"]').count(),1);await panel.getByRole('button',{name:'Review action'}).click();await page.locator('#stellar-confirm[open]').waitFor();assert.match(await page.locator('#stellar-confirm-text').textContent(),/4 Coin/);await page.locator('#stellar-confirm button[value=cancel]').click();
   const facility={Farmer:'field',Rancher:'barn',Chef:'oven',Craftsman:'workshop'}[role];
   await panel.locator('[data-facility='+facility+']').click();
   await panel.locator('.stellar-activity-tabs').getByRole('button',{name:{Farmer:'Care for expanded field',Rancher:'Care for animal',Chef:'Prepare recipe',Craftsman:'Start crafting'}[role],exact:true}).click();
   assert.ok(await panel.locator('.facility-fields select').count()>0);
   assert.ok(await panel.locator('.apiary-overview .chef-tile').count()>0);
   if(role==='Farmer')assert.deepEqual(await panel.locator('.facility-fields select').nth(1).locator('option').allTextContents(),['Plant']);
   if(role==='Rancher'){const animalSlot=panel.locator('.facility-fields select').first();await animalSlot.selectOption('1');assert.deepEqual(await panel.locator('.facility-fields select').nth(2).locator('option').allTextContents(),['hay','cattle Feed']);}
   if(role!=='Rancher'){assert.ok(await panel.locator('.stellar-item-picker button').count()>0);}
   if(['Chef','Craftsman'].includes(role)){
    const cards=panel.locator('.shared-production-picker .estate-recipe');
    assert.ok(await cards.count()>0);
    const picker=cards.first().locator('.estate-recipe-select');
    await picker.click();assert.equal(await picker.getAttribute('aria-pressed'),'true');
    assert.equal(await cards.first().getAttribute('data-selected'),'true');
   }
   if(['Chef','Craftsman'].includes(role)){await panel.getByRole('button',{name:'Check ingredients'}).click();await panel.locator('.facility-result').getByText('Seed: 6 / 2',{exact:false}).waitFor();}

   assert.equal(await page.locator('#stellar-coin').textContent(),'20 Coin');
   await menu('guide');await page.locator('#stellar-guide summary').click();assert.ok(await page.locator('[data-guide-content] button').count()>3);
   await page.locator('#stellar-guide summary').click();
   await menu('trade');await page.locator('#stellar-trade summary').click();await page.locator('[data-trade-all]').click();await page.locator('[data-trade-list] button').waitFor();await page.locator('[data-trade-older]').click();await page.getByRole('button',{name:/#2 ·/}).waitFor();await page.locator('[data-trade-browse]').click();await page.locator('[data-trade-list] button').click();
   await page.locator('[data-trade-result]').getByRole('button',{name:'Accept request'}).waitFor();
   assert.match(await page.locator('[data-trade-result]').textContent(),/5 Coin reward/);
   assert.ok(await page.locator('#stellar-trade .chef-tile').count()>0);
   assert.equal(await page.locator('[data-trade-result] .game-primary').textContent(),'Accept request');
   await page.getByLabel('Trade type').selectOption('nft');await page.getByLabel('Listing number').fill('7');await page.locator('#stellar-trade form button').click();await page.locator('.stellar-nft-card').waitFor();assert.match(await page.locator('.stellar-nft-card').textContent(),/Growhaven Hoe #7/);await page.locator('[data-trade-result]').getByRole('button',{name:'Buy NFT · 4 Coin'}).waitFor();
   await page.locator('[data-trade-result]').getByRole('button',{name:'Buy NFT · 4 Coin'}).click();await page.locator('#stellar-confirm[open]').waitFor();assert.match(await page.locator('#stellar-confirm-text').textContent(),/4 Coin/);await page.locator('#stellar-confirm').getByRole('button',{name:'Cancel',exact:true}).click();await page.getByLabel('Trade type').selectOption('order');
   await page.locator('#stellar-trade summary').click();
   await closeMenu();
   // Exercise the real WebGL scene in desktop Chromium, not an image or stub.
   if(viewport.width===1280){
    await menu('travel');await page.locator('#stellar-enter-estate').click();
    try{await page.locator('#stellar-estate[data-scene=ready]').waitFor({timeout:30000});}catch(error){console.error('Estate status:',await page.locator('#status').textContent(),errors);throw error;}
    assert.equal(await page.locator('#stellar-estate').getAttribute('data-coin'),'20');
    if(role==='Farmer'){
     assert.equal(await page.locator('#stellar-estate').getAttribute('data-peers'),'0');
     await menu('social');await page.locator('[data-stellar-presence]').click();await page.locator('#stellar-estate[data-peers="1"]').waitFor();
     await page.locator('[data-stellar-presence]').click();await page.locator('#stellar-estate[data-peers="0"]').waitFor();
     await closeMenu();console.log('PASS opt-in anonymous Stellar peer rendering and removal');
    }
    assert.equal(await page.locator('[data-estate-hud] .stat b').first().textContent(),'20');
    assert.equal(await page.locator('[data-estate-hud] img[data-hud-art=coins]').count(),1);
    assert.equal(await page.locator('.stellar-game-hud').evaluate(el=>getComputedStyle(el).display),'grid');
    const hudLayout=await page.evaluate(()=>{
      const stage=document.querySelector('.stellar-scene-stage').getBoundingClientRect();
      const tools=document.querySelector('#stellar-hud-tools').getBoundingClientRect();
      const res=document.querySelector('[data-estate-hud]').getBoundingClientRect();
      const analog=document.querySelector('[data-stick]').getBoundingClientRect();
      const inside=r=>r.left>=stage.left-1&&r.right<=stage.right+1&&r.top>=stage.top-1&&r.bottom<=stage.bottom+1;
      return {inside:[tools,res,analog].every(inside),separate:res.bottom<=tools.top+1||tools.bottom<=res.top,below:analog.top>=tools.bottom};
    });
    assert.deepEqual(hudLayout,{inside:true,separate:true,below:true});
    await page.locator('#stellar-right-toggle').click();assert.equal(await page.locator('#stellar-hud-tools').isVisible(),false);
    await page.locator('#stellar-right-toggle').click();assert.equal(await page.locator('#stellar-hud-tools').isVisible(),true);
    await page.locator('#stellar-left-toggle').click();assert.equal(await page.locator('#stellar-location-readout').isVisible(),false);assert.equal(await page.locator('[data-estate-hud]').isVisible(),true);
    await page.locator('#stellar-left-toggle').click();assert.equal(await page.locator('#stellar-location-readout').isVisible(),true);
    await page.locator('.estate-navigation summary').click();
    await page.locator('[data-estate-map] select').selectOption('home');
    assert.ok((await page.locator('[data-estate-map] polyline').getAttribute('points')).length>4);
    await page.locator('.estate-navigation summary').click();
    if(role==='Rancher')assert.equal(await page.locator('#stellar-estate').getAttribute('data-animals'),'2');
    const models=await page.locator('#stellar-estate').getAttribute('data-models');
    assert.equal(await page.locator('#stellar-estate').getAttribute('data-cosmetics'),'founderJacket');
    assert.match(models,/home/);assert.match(models,/warehouse/);assert.equal(await page.locator('#stellar-estate').getAttribute('data-warehouse-used'),'6');assert.equal(await page.locator('#stellar-estate').getAttribute('data-warehouse-reserved'),'3');
    if(role==='Rancher'){assert.match(models,/barn/);assert.match(models,/apiary/);assert.equal(await page.locator('#stellar-estate').getAttribute('data-hives'),'2');assert.equal(await page.locator('#stellar-estate').getAttribute('data-colonies'),'2');}if(role==='Chef')assert.match(models,/cafe/);if(role==='Craftsman')assert.match(models,/workshop/);
    const before=Number(await page.locator('#stellar-estate').getAttribute('data-position-z'));
    await page.locator('#stellar-estate canvas').click();
    await page.keyboard.down('s');
    try{await page.waitForFunction(z=>Number(document.getElementById('stellar-estate').dataset.positionZ)>z+.05,before,{timeout:15000});}finally{await page.keyboard.up('s');}
   }
   if(viewport.width===1280&&role==='Farmer'){
    const move=async(key,predicate,arg)=>{await page.keyboard.down(key);try{await page.waitForFunction(predicate,arg,{timeout:45000});}finally{await page.keyboard.up(key);}};
    await move('a',()=>Number(document.getElementById('stellar-estate').dataset.positionX)<-9.75);
    await move('w',()=>document.getElementById('stellar-estate').dataset.room==='home');
    await move('s',()=>Number(document.getElementById('stellar-estate').dataset.positionZ)>-20.8);
    await move('d',()=>Number(document.getElementById('stellar-estate').dataset.positionX)>-.2);
    assert.equal(await page.locator('#stellar-estate').getAttribute('data-room'),'');
    console.log('PASS Farmer walked through home door and exited');
   }
   if(viewport.width===1280&&role==='Farmer'){
    await menu('wardrobe');await page.locator('#stellar-wardrobe summary').click();
    await page.locator('#stellar-wardrobe .v015-slots').getByRole('button',{name:'Top',exact:true}).click();
    assert.ok(await page.locator('#stellar-wardrobe .v015-garment').count()>0);
    await page.locator('#stellar-wardrobe').getByRole('button',{name:'Unequip',exact:true}).click();
    await page.locator('#stellar-confirm button[value=approve]').click();
    await page.waitForFunction(()=>document.getElementById('stellar-estate').dataset.cosmetics==='');
    await page.locator('#stellar-wardrobe').getByRole('button',{name:'Equip',exact:true}).click();
    await page.locator('#stellar-confirm button[value=approve]').click();
    await page.waitForFunction(()=>document.getElementById('stellar-estate').dataset.cosmetics==='founderJacket');
    await page.locator('#stellar-wardrobe summary').click();
    console.log('PASS confirmed cosmetic equip and unequip updates live avatar');
   }
   await menu('facilities');await panel.locator('[data-facility=quests]').click();
   await panel.getByRole('button',{name:'Refresh daily quest'}).click();
   await panel.getByRole('button',{name:'Complete daily request'}).waitFor();
   assert.equal(await panel.getByRole('button',{name:'Complete daily request'}).isDisabled(),true);
   await panel.getByRole('button',{name:'Rankings',exact:true}).click();await panel.getByRole('button',{name:'Refresh rankings'}).click();await panel.getByText('Your rank: 1 / 1 · 20 points').waitFor();
   await panel.getByRole('button',{name:'Referrals',exact:true}).click();await panel.getByRole('button',{name:'Refresh referrals'}).click();await panel.getByText('Your code: 1').waitFor();await panel.getByText('Player #2 · Registered').waitFor();
   await page.locator('[data-facility=warehouse]').click();
   assert.equal(await page.locator('#stellar-facilities.village-game-dialog .game-primary').count(),1);
   assert.ok(await page.locator('#stellar-facilities .chef-tile img').count()>0);
   assert.equal(await page.locator('#stellar-facilities select[aria-label="Choose activity"]').isVisible(),false);
   assert.equal(await page.locator('#stellar-facilities .stellar-activity-tabs [aria-pressed=true]').count(),1);
   assert.match(await page.locator('.apiary-overview').textContent(),/6 stored \+ 3 reserved \/ 24 capacity/);
   if(viewport.width===1280&&['Chef','Craftsman'].includes(role)){
    await closeMenu();await page.locator('#stellar-estate canvas').click();
    const target=role==='Chef'?'cafe':'workshop',front=role==='Chef'?-2.4:-5.4;
    const move=async(key,predicate,arg)=>{await page.keyboard.down(key);try{await page.waitForFunction(predicate,arg,{timeout:45000});}finally{await page.keyboard.up(key);}};
    // Walk across the front approach and through the actual door; no injected position.
    await move('w',z=>Number(document.getElementById('stellar-estate').dataset.positionZ)<z,front+1.6);
    await move(role==='Chef'?'a':'d',role=>{const x=Number(document.getElementById('stellar-estate').dataset.positionX);return role==='Chef'?x<-7.85:x>6.85;},role);
    await move('w',room=>document.getElementById('stellar-estate').dataset.room===room,target);
    assert.equal(await page.locator('#stellar-estate').getAttribute('data-room'),target);
    await move('s',()=>document.getElementById('stellar-estate').dataset.room==='');
    console.log('PASS '+role+' walked through real doorway and exited');
   }
   if(role==='Rancher'){
    await menu('facilities');await page.locator('[data-facility=apiary]').click();
    assert.match(await page.locator('.apiary-overview').textContent(),/Hive #15 · Colony #21/);
    await page.locator('#stellar-facilities .stellar-activity-tabs').getByRole('button',{name:'Assign colony to hive',exact:true}).click();
    const inputs=page.locator('.facility-fields select');
    assert.equal(await inputs.nth(0).inputValue(),'22');assert.equal(await inputs.nth(1).inputValue(),'17');
    await page.locator('#stellar-facilities .stellar-activity-tabs').getByRole('button',{name:'Care for bees',exact:true}).click();
    assert.equal(await inputs.nth(0).inputValue(),'21');
   }
   await menu('production');await page.evaluate(()=>window.holdReceipt=true);
   await page.getByRole('button',{name:action,exact:true}).click();
   await page.locator('#stellar-confirm button[value=approve]').click();
   await page.locator('#stellar-pending').waitFor({state:'visible'});
   assert.equal(await page.locator('#stellar-work').isVisible(),false);
   if(role==='Farmer'&&viewport.width===1280){
    // A pending receipt resolves without another player click or wallet approval.
    await page.locator('#stellar-pending').waitFor({state:'hidden',timeout:20000});
   }else await page.locator('#stellar-receipt').click();
   await page.locator('#stellar-work').waitFor({state:'visible'});
   if(role==='Farmer'){assert.equal(await page.getByRole('button',{name:'Plant wheat',exact:true}).count(),0);assert.equal(await page.getByRole('button',{name:'Harvest wheat',exact:true}).count(),1);}
   if(viewport.width===1280){
    if(role==='Farmer')assert.equal(await page.locator('#stellar-estate').getAttribute('data-crop'),'wheat');
    assert.equal(await page.locator('#stellar-estate').getAttribute('data-confirmed-operation'),role==='Farmer'?'crop_action':role==='Rancher'?'animal_action':'start_job');
    assert.equal(await page.locator('#stellar-estate').getAttribute('data-work-motion'),({Farmer:'plant',Rancher:'animal-water',Chef:'bake',Craftsman:'hammer'})[role]);
    if(role==='Farmer'){
     await menu('travel');await page.locator('#stellar-enter-village').click();await page.locator('#stellar-estate[data-area=village][data-scene=ready]').waitFor();
     assert.equal(await page.locator('#stellar-production').isVisible(),false);assert.equal(await page.locator('[data-facility=field]').count(),0);assert.equal(await page.locator('[data-facility=orders]').count(),1);
     await menu('social');await page.locator('[data-stellar-presence]').click();await page.locator('#stellar-estate[data-peers="1"]').waitFor();
     await closeMenu();await page.locator('#stellar-estate canvas').click();await page.keyboard.down('w');try{await page.waitForFunction(()=>document.getElementById('stellar-estate').dataset.near==='return-estate',{timeout:30000});}finally{await page.keyboard.up('w');}
     await page.locator('[data-interact]').click();await page.locator('#stellar-estate[data-area=estate][data-scene=ready]').waitFor();
     assert.equal(await page.locator('#stellar-estate').getAttribute('data-peers'),'0');assert.equal(await page.locator('#stellar-production').isVisible(),false);
     console.log('PASS Public Village shared room, public facility filter and return portal');
    }
    await menu('travel');await page.locator('#stellar-exit-estate').click();
    assert.equal(await page.locator('#stellar-estate canvas').count(),0);
   }
   assert.deepEqual(errors,[]);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   console.log('PASS '+viewport.width+' '+role+' enrollment, starter, fee consent, pending, receipt');
   await page.close();
  }
 }
}finally{await browser?.close();server.close();}
