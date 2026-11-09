/** Offline preview simulator ONLY. Authoritative play uses GrowhavenGame.sol. */
export const CROPS = Object.freeze({
  1: { name: 'Wheat', icon: '🌾', seedPrice: 10, sellPrice: 24, seconds: 40, yield: 3, itemId: 11 },
  2: { name: 'Carrot', icon: '🥕', seedPrice: 16, sellPrice: 38, seconds: 70, yield: 3, itemId: 12 },
  3: { name: 'Corn', icon: '🌽', seedPrice: 25, sellPrice: 62, seconds: 110, yield: 3, itemId: 13 },
});
export const ITEM_NAMES = Object.freeze({1:'Wheat Seeds',2:'Carrot Seeds',3:'Corn Seeds',11:'Wheat',12:'Carrot',13:'Corn',21:'Irrigation Kit'});
const requireCrop = id => { const c = CROPS[id]; if (!c) throw new Error('Unknown crop'); return c; };
const requireQty = q => { if (!Number.isSafeInteger(q) || q < 1 || q > 10000) throw new Error('Invalid quantity'); };
function plotAt(s, i) {
  if (!Number.isInteger(i) || i < 0 || i >= s.plots.length) throw new Error('Invalid plot');
  const p=s.plots[i]; if (!p.unlocked) throw new Error('Plot is locked'); return p;
}
export function createFarm(now=Date.now()/1000) {
  return { version: 1, coins: 500, level: 1, irrigation: 0, items: { 1:6, 2:3, 3:2, 11:0, 12:0, 13:0, 21:0 },
    plots: Array.from({length:12},(_,i)=>({ id:1000000+i, unlocked:i<6, crop:0, plantedAt:0, readyAt:0, watered:false })),
    autoSell: {}, log:[{ kind:'start', at: now, detail:'Your first farm is ready.' }]
  };
}
export function getPlotStatus(plot, now=Date.now()/1000) {
  if (!plot.unlocked) return 'locked';
  if (!plot.crop) return 'empty';
  return now >= plot.readyAt ? 'ready' : 'growing';
}
export function plant(s, index, kind, now=Date.now()/1000) {
  const crop=requireCrop(kind), p=plotAt(s,index);
  if (p.crop) throw new Error('Plot occupied');
  if (!s.items[kind]) throw new Error('Not enough seeds');
  s.items[kind]--;
  p.crop=kind;p.plantedAt=now;p.readyAt=now+crop.seconds-(s.irrigation?8:0);p.watered=false;
  s.log.push({kind:'plant',at:now,detail:`Planted ${crop.name} on Plot ${index+1}`});return p;
}
export function water(s,index,now=Date.now()/1000){
  const p=plotAt(s,index);
  if(!p.crop)throw new Error('Plot is empty');
  if(p.watered)throw new Error('Already watered');
  if(now>=p.readyAt)throw new Error('Already ready for harvest');
  p.watered=true;p.readyAt-=10;
  s.log.push({kind:'water',at:now,detail:`Watered Plot ${index+1}`});return p;
}
export function harvest(s,index,now=Date.now()/1000){
  const p=plotAt(s,index);
  if(!p.crop)throw new Error('Plot is empty');
  if(now<p.readyAt)throw new Error('Crop is not ready');
  const crop=requireCrop(p.crop),amount=crop.yield+(s.irrigation?1:0);
  s.items[crop.itemId]=(s.items[crop.itemId]||0)+amount;
  p.crop=0;p.plantedAt=0;p.readyAt=0;p.watered=false;
  s.log.push({kind:'harvest',at:now,detail:`Harvested ${amount} ${crop.name}`});
  const rule=s.autoSell[crop.itemId];
  if(rule?.enabled && crop.sellPrice>=rule.minPrice){
    s.items[crop.itemId]-=amount;s.coins+=amount*crop.sellPrice;
    s.log.push({kind:'auto-sell-demo',at:now,detail:`Preview auto-sold ${amount} ${crop.name}`});
  }
  return amount;
}
export function buySeeds(s,kind,qty=1,now=Date.now()/1000){
  const crop=requireCrop(kind);requireQty(qty);const cost=crop.seedPrice*qty;
  if(s.coins<cost)throw new Error('Not enough coins');
  s.coins-=cost;s.items[kind]=(s.items[kind]||0)+qty;
  s.log.push({kind:'buy',at:now,detail:`Purchased ${qty} ${crop.name} seeds`});return cost;
}
export function sell(s,kind,qty=1,now=Date.now()/1000){
  const crop=requireCrop(kind);requireQty(qty);
  if((s.items[crop.itemId]||0)<qty)throw new Error('Not enough inventory');
  s.items[crop.itemId]-=qty;const earned=crop.sellPrice*qty;s.coins+=earned;
  s.log.push({kind:'sell',at:now,detail:`Sold ${qty} ${crop.name} for ${earned} Coin`});return earned;
}
export function upgrade(s,now=Date.now()/1000){
  if(s.irrigation)throw new Error('Irrigation already purchased');
  if(s.coins<250)throw new Error('Not enough coins');
  s.coins-=250;s.irrigation=1;s.items[21]=1;
  s.log.push({kind:'upgrade',at:now,detail:'Irrigation Kit installed'});
}
export function expand(s,now=Date.now()/1000){
  const unlocked=s.plots.filter(p=>p.unlocked).length;
  if(unlocked>=12)throw new Error('All plots already unlocked');
  if(s.coins<400)throw new Error('Not enough coins');
  s.coins-=400;
  for(let i=unlocked;i<Math.min(12,unlocked+4);i++)s.plots[i].unlocked=true;
  s.log.push({kind:'expand',at:now,detail:'Expanded farmland'});
}
export function configureAutoSell(s,kind,enabled,minPrice=0){
  const crop=requireCrop(kind);if(!Number.isSafeInteger(minPrice)||minPrice<0)throw new Error('Invalid price');
  s.autoSell[crop.itemId]={enabled:Boolean(enabled),minPrice};
}
export function loadDemo(){
  try { const state=JSON.parse(localStorage.getItem('growhaven-demo-v1')||'null');
    if(state?.version===1 && Array.isArray(state.plots) && state.plots.length===12 && Number.isSafeInteger(state.coins) && state.coins>=0)return state;
  }catch{}return createFarm();
}
export function saveDemo(s){try{localStorage.setItem('growhaven-demo-v1',JSON.stringify(s))}catch{}}
