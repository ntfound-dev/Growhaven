import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gameplayProfile} from '../../../app/chain/stellar-gameplay.mjs';
import {stellarHome} from '../../../app/chain/stellar-gameplay.mjs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
let failed=false;
try{
for(const width of [1280,390])for(const role of ['Farmer','Rancher','Chef','Craftsman','Village'])for(const network of ['stellar','gno']){
 const name=network+'-'+role+'-'+width;
 if(process.argv[2]&&!name.match(process.argv[2]))continue;
 const page=await browser.newPage({viewport:{width,height:800},deviceScaleFactor:0.5,isMobile:width===390,hasTouch:width===390});
 const errors=[];
 try{
 page.on('pageerror',e=>{errors.push(e.message);console.log(name,e.stack?.slice(0,400));});
 page.on('console',m=>{if(m.type()==='error')console.log(name,m.text().slice(0,300));});
 const visitor=role==='Village';
 const player={username:'Grow',gender:['Female'],role:['Selected',[visitor?'Farmer':role]],starter:['Claimed'],property_nft:7,character_nft:1,coin:20,warehouse:24,inventory:{seed:6},facility_slots:3,energy:100,happiness:100,satiety:100,hydration:100,water:6};
 const actor='G'+'A'.repeat(55);
 await page.addInitScript(({actor,network,visitor})=>{
  if(network==='stellar'&&!visitor)sessionStorage.setItem('growhaven:stellar:connected',actor);
  const frame=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>setTimeout(()=>frame(f),180);
 },{actor,network,visitor});
 await page.route('https://**',r=>r.abort());
 await page.route('**/stellar-wallet.mjs',r=>r.fulfill({contentType:'text/javascript',body:`
 export const readPublicOrders=async()=>({ledger:1,records:[]});
 export function createStellarBrowserWallet(){const account=()=>'${actor}';return {account,resume:async()=>account(),pending:()=>null,read:async op=>op==='player'?${JSON.stringify(player)}:null}}
 `}));
 // A matching Gno wallet fixture supplies the same stock and profession to the real session.
 const account='g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec';
 const profile={...gameplayProfile(player,role,true),account,character:{owner:account,username:'Grow',gender:'female'},starter:{role,state:'CLAIMED'},propertyId:7};
 if(network==='gno'&&!visitor)await page.route('**/chain/world-wallet.mjs*',async r=>{
 const src=await readFile((process.env.SCENE_DIST??'dist')+'/app/chain/world-wallet.mjs','utf8');
 await r.fulfill({contentType:'text/javascript',body:src.replace('export function createWorldWallet(','function originalWallet(')+`
 export function createWorldWallet({realm}={}){
 const scope={account:'${account}',chainId:'onyx-1',realm};
 const read=async()=>({...(${JSON.stringify(profile)}),realm});
 return {resume:async()=>scope,read,readVillage:read,profile:read,recovery:()=>null};
 }`});
 });
 const path=(visitor?'./village.html?realm=v013&network=stellar':stellarHome(profile)).replace('&network=stellar',network==='stellar'?'&network=stellar':'');
 const farm=path.includes('play.html');
 await page.goto(new URL(path,(process.env.BASE_URL??'http://127.0.0.1:4190')+'/app/').href);
 await page.waitForFunction(()=>!document.body.classList.contains('entry-loading')||document.querySelector('[data-state=error]'),null,{timeout:60000});
 await page.locator(farm?"#entry-screen":"#village-loading").waitFor({state:"hidden",timeout:60000});
 await page.waitForTimeout(800);
 const result=await page.evaluate(()=>({url:location.pathname+location.search,text:document.body.innerText.slice(0,100),canvas:document.querySelectorAll('canvas').length,modules:performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname).filter(p=>/pages\/(game|village)\.mjs|stellar-estate\.mjs/.test(p))}));
 console.log(name,JSON.stringify(result));
 assert.deepEqual(result.modules,[farm?'/app/pages/game.mjs':'/app/pages/village.mjs']);
 assert.ok(result.canvas>0);
 if(network==="stellar"){
  const options=await page.locator(".session-duration select option").evaluateAll(nodes=>nodes.map(n=>n.value));
  assert.deepEqual(options,["20","30","60"]);
 }
 assert.deepEqual(errors,[]);
 await page.screenshot({path:(process.env.SCENE_OUTPUT??'evidence/shared')+'/'+(process.env.SCENE_PREFIX??'')+name+'.png',timeout:60000});
 if(process.env.CHECK_PANELS){
  const open=async (trigger,dialog)=>{
   await page.locator(trigger).evaluate(button=>button.click());
   await page.locator(dialog+'[open]').waitFor({timeout:5000});
   await page.locator(dialog).evaluate(panel=>panel.close());
  };
  if(farm)await open('#world-open-panel','#world-panel');
  if(network==='stellar')await open(farm?'#gameplay-session-open':'#village-session-toggle',farm?'#gameplay-session-dialog':'#village-session-dialog');
  assert.deepEqual(errors,[]);
  console.log('PASS panel handlers',name);
 }
 }catch(e){failed=true;console.log('FAIL',name,e.message.slice(0,160),page.url(),await page.locator('body').innerText({timeout:2000}).then(s=>s.slice(0,95)).catch(()=>''));}
 finally{await page.close();}
}
}finally{await browser.close();}
if(failed)process.exitCode=1;
