import { CROPS, ITEM_NAMES, loadDemo, saveDemo, createFarm, getPlotStatus, plant, water, harvest, buySeeds, sell, upgrade, expand, configureAutoSell } from './engine.js';
import { GameChain, resolveGameAddress, saveGameAddress } from './chain.js';
import { worldSVG } from './world.js';

const $ = id => document.getElementById(id);
const chain = new GameChain();
let state = loadDemo();
let demoState = state;
let mode = 'preview';
let page = 'farm';
let selected = 0;
let seedKind = 1;
let filter = 'all';
let busy = false;
let toastTimeout;
let pollInFlight = false;
let lastRenderedStatus = '';
const cropNames = Object.entries(CROPS);
const safe = str => String(str).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const fmt = n => Number(n||0).toLocaleString('en-US');
const formatTime = secs => { const n = Math.max(0,Math.ceil(secs)); return n>=60?`${Math.floor(n/60)}m ${String(n%60).padStart(2,'0')}s`:`${n}s`; };
const status = plot => getPlotStatus(plot, Math.floor(Date.now()/1000));
function showToast(message, isError=false){
  const el=$('toast'); el.textContent=message;el.classList.toggle('error',isError);el.classList.add('show');
  clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.classList.remove('show'),isError?5000:3000);
}
const selectedPlot = () => state?.plots?.[selected] || null;
function displayScreen(){
  const screens={farm:'farmView',inventory:'inventoryView',market:'marketView',upgrade:'upgradeView'};
  for(const [name,id] of Object.entries(screens)) $(id).hidden=name!==page;
  document.querySelectorAll('[data-page]').forEach(b=>{b.classList.toggle('active',b.dataset.page===page);if(b.dataset.page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
}
function renderWorld(){
  const mobile=window.matchMedia('(max-width:760px)').matches;
  $('world').innerHTML=worldSVG(state,selected,Date.now()/1000,mobile);
  const plot=selectedPlot();
  const statusNow=plot?status(plot):'unclaimed';
  if(lastRenderedStatus!==statusNow){lastRenderedStatus=statusNow;renderDock();}
}
function renderTop(){
  $('coinBalance').textContent=state?fmt(state.coins):'—';
  $('marketCoin').textContent=state?fmt(state.coins):'—';
  $('sideLevel').textContent=String(state?.level||1).padStart(2,'0');
  const modeEl=$('modeBtn');modeEl.textContent=mode==='onchain'?'ON-CHAIN':'DEMO';modeEl.classList.toggle('chain',mode==='onchain');
  $('walletBtn').title=mode==='onchain'?`Connected: ${chain.wallet}`:'Connect an EVM wallet to Base Sepolia';
  $('walletBtn').querySelector('.desktop-only').textContent=mode==='onchain'?`${chain.wallet.slice(0,5)}…${chain.wallet.slice(-4)}`:'Wallet';
  $('farmFootnote').textContent=mode==='onchain'?'All gameplay operations are submitted to Base Sepolia. Await confirmation before repeating an action.':
    'PREVIEW ONLY: actions and inventory are simulated locally; no NFT is minted and no real reward is issued.';
}
function renderQuest(){
  const planted=state?.plots?.filter(p=>p.crop>0).length||0;
  const progress=Math.min(3,planted);
  $('questBar').style.width=`${(progress/3)*100}%`;
  $('questText').textContent=progress===3?'Quest complete!':`${progress} / 3 currently planted`;
}
function renderSeeds(){
  $('seedOptions').innerHTML=cropNames.map(([key,c])=>{
    const amount=state?.items?.[key]||0;
    return `<button class="seed-option ${Number(key)===seedKind?'selected':''}" data-seed="${key}" aria-pressed="${Number(key)===seedKind}">
      <span class="seed-icon">${c.icon}</span><span class="seed-info"><strong>${c.name}</strong><small>Grow ${formatTime(c.seconds)}</small></span>
      <span class="seed-stock">${fmt(amount)} left<br>🪙 ${c.seedPrice}</span></button>`;
  }).join('');
  const c=CROPS[seedKind];$('equippedSeed').textContent=`${c.icon} ${c.name} · ${state?.items?.[seedKind]||0} in bag`;
  $('equippedDetail').textContent=`Growing time ${c.seconds-(state?.irrigation?8:0)} seconds`;
}
function renderDock(){
  const p=selectedPlot(),btn=$('primaryAction'),waterBtn=$('waterBtn');
  const c=CROPS[seedKind];const s=p?status(p):'unclaimed';
  const heading=$('dockHeading'),desc=$('dockDescription');
  waterBtn.hidden=true;btn.disabled=busy;let action='plant',text='PLANT '+c.name.toUpperCase();
  if(!state){heading.textContent='Your farm is waiting';desc.textContent='Claim your starter land on Base Sepolia.';text='CLAIM MY FARM';action='claim';}
  else if(s==='empty'){
    heading.textContent=`Plot ${selected+1} · Ready to plant`;
    desc.textContent=mode==='onchain'?'Planting needs a wallet confirmation.':`Choose ${c.name} and grow your business.`;
    if(!state.items[seedKind]){text='BUY SEEDS FIRST';action='buy';}
  }else if(s==='growing'){
    heading.textContent=`${CROPS[p.crop].icon} ${CROPS[p.crop].name} is growing`;
    desc.textContent=`Ready in ${formatTime(p.readyAt-Date.now()/1000)}${p.watered?' · Watered':''}`;
    text='GROWING';btn.disabled=true;
    if(!p.watered){waterBtn.hidden=false;waterBtn.disabled=busy;}
  }else if(s==='ready'){
    heading.textContent=`Harvest time! 🌾`;
    desc.textContent=`${CROPS[p.crop].name} is ready · collect NFT produce`;
    text='HARVEST NOW';action='harvest';
  }else if(s==='locked'){
    heading.textContent='Expand your farmland';desc.textContent='Unlock more plots with earned Coin.';
    text='EXPAND LAND';action='expand';
  }
  $('plotHint').textContent=!state?'✦ CLAIM YOUR FIRST FARM':s==='ready'?'✦ HARVEST READY':s==='locked'?'🔒 LAND UNAVAILABLE':`✦ PLOT ${String(selected+1).padStart(2,'0')} · ${s.toUpperCase()}`;
  btn.dataset.action=action;btn.innerHTML=`${safe(text)} <span>➜</span>`;
}
function renderInventory(){
  const list=[
    [1,'🌾','Seed'],[2,'🥕','Seed'],[3,'🌽','Seed'],
    [11,'🌾','Harvest'],[12,'🥕','Harvest'],[13,'🌽','Harvest'],[21,'🪣','Tool']
  ];
  const include=(id,type)=>filter==='all'||(filter==='crops'&&type==='Harvest')||(filter==='seeds'&&type==='Seed')||(filter==='tools'&&type==='Tool');
  const cards=list.filter(([id,,type])=>include(id,type)).map(([id,emoji,type])=>{
    const count=state?.items?.[id]||0;
    return `<article class="inventory-card"><div class="inventory-top"><div class="inventory-icon">${emoji}</div><span class="inventory-count">× ${fmt(count)}</span></div>
      <h4 class="inventory-name">${ITEM_NAMES[id]}</h4><p class="inventory-type">${type} • ERC-1155 ${mode==='onchain'?'NFT':'preview'}</p></article>`;
  }).join('');
  const count=state?.plots.filter(p=>p.unlocked).length||0;
  const land=filter==='all'?`<article class="inventory-card"><div class="inventory-top"><div class="inventory-icon">🏞️</div><span class="inventory-count">× ${count}</span></div><h4 class="inventory-name">Land Plot NFTs</h4><p class="inventory-type">Unique plots • ${mode==='onchain'?'on-chain':'preview'}</p></article>`:'';
  $('inventoryGrid').innerHTML=cards+land;
  $('inventoryTotal').textContent=fmt((state?Object.values(state.items).reduce((a,b)=>a+Number(b||0),0):0)+count);
  $('inventoryFilters').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.filter===filter));
}
function renderMarket(){
  $('marketHarvest').textContent=fmt(state?[11,12,13].reduce((t,id)=>t+(state.items[id]||0),0):0);
  $('marketItems').innerHTML=cropNames.map(([kind,c])=>{
    const harvested=state?.items?.[c.itemId]||0,seeds=state?.items?.[kind]||0;
    return `<article class="market-card">
      <div class="market-card-head"><div class="market-icon">${c.icon}</div><div><h4>${c.name}</h4><div class="price">🪙 ${c.sellPrice} Coin</div><div class="price-trend">+3 crop per harvest</div></div></div>
      <p class="market-description">In bag: ${fmt(harvested)} harvested · ${fmt(seeds)} seeds. Seed price: ${c.seedPrice} Coin.</p>
      <div class="market-buy-sell"><button class="soft-button" data-action="buy" data-kind="${kind}" ${busy?'disabled':''}>+ BUY SEED · ${c.seedPrice}</button>
      <button class="primary-button" data-action="sell" data-kind="${kind}" ${busy||!harvested?'disabled':''}>SELL 1 · +${c.sellPrice}</button></div></article>`;
  }).join('');
}
function renderUpgrade(){
  const level=state?.irrigation||0;
  const count=state?.plots?.filter(p=>p.unlocked).length||0;
  const opts=[['🪣','Irrigation System','Shorter growing time and +1 crop per harvest.',250,'upgrade',level?'INSTALLED':'INSTALL UPGRADE',Boolean(level)],
    ['🏞️','Expand Farmland','Mint 4 additional unique land-plot NFTs, up to 12.',400,'expand',count>=12?'MAXIMUM LAND':'EXPAND +4 PLOTS',count>=12]];
  $('upgrades').innerHTML=opts.map(([icon,title,desc,cost,action,button,done])=>
    `<article class="upgrade-card"><div class="upgrade-icon">${icon}</div><h3>${title}</h3><p>${desc}</p><div class="upgrade-cost">🪙 ${fmt(cost)} Coin</div>
    <button class="primary-button" data-action="${action}" ${busy||done?'disabled':''}>${button} ➜</button></article>`).join('');
  $('autoSellRows').innerHTML=cropNames.map(([kind,c])=>{
    const enabled=Boolean(state?.autoSell?.[c.itemId]?.enabled);
    return `<div class="automation-row"><strong>${c.icon} ${c.name}</strong><span>Sell each harvest at ≥ ${c.sellPrice} Coin</span>
    <button class="${enabled?'active':''}" data-action="autosell" data-kind="${kind}" ${busy?'disabled':''}>${enabled?'TURN OFF':'TURN ON'}</button></div>`;
  }).join('');
}
function render(){displayScreen();renderWorld();renderTop();renderQuest();renderSeeds();renderDock();renderInventory();renderMarket();renderUpgrade();}
function setPage(name){if(!['farm','inventory','market','upgrade'].includes(name))return;page=name;displayScreen();window.scrollTo({top:0,behavior:'instant'});if(page==='farm')renderWorld();}
async function action(name,kind){
  if(busy)return;
  const now=Math.floor(Date.now()/1000);
  const p=selectedPlot();
  if(mode==='preview'){
    if(!state){state=createFarm(now);demoState=state;}
    switch(name){
      case 'claim':state=createFarm(now);break;
      case 'plant':plant(state,selected,seedKind,now);break;
      case 'water':water(state,selected,now);break;
      case 'harvest':harvest(state,selected,now);break;
      case 'buy':buySeeds(state,kind||seedKind,1,now);break;
      case 'sell':sell(state,kind||seedKind,1,now);break;
      case 'upgrade':upgrade(state,now);break;
      case 'expand':expand(state,now);break;
      case 'autosell':{const k=kind||seedKind,was=Boolean(state.autoSell?.[CROPS[k].itemId]?.enabled);configureAutoSell(state,k,!was,CROPS[k].sellPrice);break;}
      default:throw new Error('Unknown action');
    }
    demoState=state;saveDemo(demoState);
    showToast((state.log?.at(-1)?.detail)||'Saved in local preview');render();return;
  }
  busy=true;render();showToast('Confirm the testnet transaction in your EVM wallet…');
  try{
    let params=[];
    switch(name){
      case 'plant':params=[p.id,seedKind];break;
      case 'water':case 'harvest':params=[p.id];break;
      case 'buy':case 'sell':params=[kind||seedKind,1];break;
      case 'autoSell':{const k=kind||seedKind;params=[k,!Boolean(state.autoSell?.[CROPS[k].itemId]?.enabled),CROPS[k].sellPrice];break;}
    }
    const tx=await chain.action(name,...params);
    state=await chain.load();
    showToast(`On-chain confirmed • ${tx.slice(0,10)}…`);
  }catch(e){showToast(e?.shortMessage||e?.message||String(e),true);}
  finally{busy=false;render();}
}
async function connectWallet(){
  if(busy)return;
  $('connectWalletBtn').disabled=true;
  try{
    chain.address=resolveGameAddress();
    await chain.connect();
    const loaded=await chain.load();
    mode='onchain';state=loaded;selected=0;
    $('settingsDialog').close();render();
    showToast(loaded?'Wallet connected • Base Sepolia on-chain':'Connected! Claim your starter farm on Base Sepolia.');
  }catch(e){showToast(e?.message||String(e),true);}
  finally{$('connectWalletBtn').disabled=false;}
}
async function pollChain(){
  if(mode!=='onchain'||busy||pollInFlight||document.hidden)return;
  pollInFlight=true;
  try{const loaded=await chain.load();state=loaded;render();}catch(e){console.warn('Growhaven polling:',e?.message);}
  finally{pollInFlight=false;}
}
document.addEventListener('click',async ev=>{
  const plot=ev.target.closest('[data-plot]');if(plot){const idx=Number(plot.dataset.plot);if(idx>=0&&idx<12){selected=idx;lastRenderedStatus='';renderWorld();renderDock();}return;}
  const nav=ev.target.closest('[data-page]');if(nav){setPage(nav.dataset.page);return;}
  const seed=ev.target.closest('[data-seed]');if(seed){seedKind=Number(seed.dataset.seed);renderSeeds();renderDock();return;}
  const fil=ev.target.closest('[data-filter]');if(fil){filter=fil.dataset.filter;renderInventory();return;}
  const btn=ev.target.closest('[data-action]');if(btn){const name=btn.dataset.action;if(name==='settings'){$('contractInput').value=resolveGameAddress();$('settingsDialog').showModal();return;}
    if(btn.disabled)return;
    try{await action(name,btn.dataset.kind?Number(btn.dataset.kind):undefined);}catch(e){showToast(e.message||String(e),true);}return;
  }
});
$('world').addEventListener('keydown',ev=>{
  if(ev.key==='Enter'||ev.key===' '){const plot=ev.target.closest('[data-plot]');if(plot){ev.preventDefault();selected=Number(plot.dataset.plot);lastRenderedStatus='';renderWorld();renderDock();}}
});
$('saveContractBtn').addEventListener('click',()=>{try{saveGameAddress($('contractInput').value.trim());chain.address=resolveGameAddress();showToast('Base Sepolia contract address saved');}catch(e){showToast(e.message,true);}});
$('connectWalletBtn').addEventListener('click',connectWallet);
$('previewBtn').addEventListener('click',()=>{mode='preview';state=demoState||loadDemo();selected=0;$('settingsDialog').close();render();showToast('Local preview • no blockchain transactions');});
window.addEventListener('resize',()=>{if(page==='farm')renderWorld();});
window.ethereum?.on?.('accountsChanged',()=>{if(mode==='onchain'){mode='preview';state=demoState;render();showToast('Wallet changed. Connect again to load on-chain state.',true);}});
window.ethereum?.on?.('chainChanged',()=>{if(mode==='onchain'){mode='preview';state=demoState;render();showToast('Network changed. Reconnect on Base Sepolia.',true);}});
setInterval(()=>{if(page==='farm'){renderWorld();renderDock();}},1000);
setInterval(pollChain,15000);
render();
