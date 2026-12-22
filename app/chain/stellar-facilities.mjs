import {warehouseView} from './stellar-estate-view.mjs';
import {projectStellarApiary,apiaryChoices} from './stellar-apiary-view.mjs';
import {groupsFor,actorReads} from './stellar-actions.mjs';
import {breedingChoices} from './stellar-breeding-view.mjs';
import {createProductionPanelUI,createEstateRecipeCard} from '../ui/production-panel-ui.mjs';
import {marketArt} from '../market/market-art.mjs';
import {fieldCards,animalCards,jobCards,productionSlots,cropChoices,animalFeedChoices,cafeTickets,cafeMenu,scopeStellarFacility} from './stellar-production-view.mjs';
import {mountStellarQuestBoard} from '../ui/stellar-quest-board.mjs';
import {ownedTools,ingredientView,repairOffer} from './stellar-equipment-view.mjs';
import {commodities,npcItems} from './stellar-market-preflight.mjs';
// Forms are generated from the typed, reviewed catalog, not arbitrary contract method input.
const make=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
const pretty=v=>typeof v==='bigint'?v.toString():Array.isArray(v)?v.map(pretty).join(' · '):v&&typeof v==='object'?Object.entries(v).map(([k,val])=>k+': '+pretty(val)).join('\n'):String(v??'Not found');
export function mountStellarFacilities(root,{read,submit,account}){
 const header=make('header'),tabs=make('nav'),title=make('h2'),content=make('div'),activities=make('nav'),form=make('form'),select=make('select'),fields=make('div'),result=make('pre'),action=make('button','Continue');
 root.classList.add('village-game-dialog','stellar-facility-panel');header.append(title);content.className='game-dialog-content';activities.className='stellar-activity-tabs';activities.setAttribute('aria-label','Facility activities');select.hidden=true;action.className='game-primary';
 tabs.className='facility-tabs';tabs.setAttribute('aria-label','Facilities');select.setAttribute('aria-label','Choose activity');action.type='submit';result.setAttribute('role','status');result.className='facility-result';fields.className='facility-fields';
 form.append(select,fields,action);content.append(tabs,activities,form,result);root.append(header,content);
 const questRoot=make('section');questRoot.className='stellar-quest-board';questRoot.hidden=true;content.append(questRoot);
 const quest=mountStellarQuestBoard(questRoot,{read,submit,account});
 const overview=make('div');overview.className='apiary-overview';content.insertBefore(overview,form);let role=null,area='estate',group=null,controls=[],busy=false,apiary=null,missingChoice=false,player=null,fixture=null;
 const human=item=>item.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
 const artFor=item=>{const img=make('img');img.className='stellar-item-art';img.alt='';try{img.src=marketArt(item);}catch{img.src='./assets/nft/tool.svg';}return img;};
 const {chefTile}=createProductionPanelUI({doc:root.ownerDocument,body:overview,artFor,line:(parent,text)=>parent.append(make('p',text))});
 function renderOverview(){overview.hidden=group?.id==='quests'||!['apiary','pantry','warehouse','field','barn','prep','stove','oven','drinks','workshop','cafe','equipment'].includes(group?.id)&&!['materials','storage'].includes(fixture);overview.replaceChildren();if(overview.hidden)return;
 if(group?.id==='cafe'){overview.append(make('p',player?.cafe?.open?'Café open':'Café closed'));for(const m of cafeMenu(player))chefTile(overview,m.item,human(m.item),m.price+' Coin · '+m.stock+' stored',null);for(const q of cafeTickets(player))chefTile(overview,q.item,q.label,q.detail,null);return;}
 const cards=group?.id==='field'?fieldCards(player):group?.id==='barn'?animalCards(player):['prep','stove','oven','drinks','workshop'].includes(group?.id)?jobCards(player).filter(job=>!job.active||!group.station||productionSlots(player,group,{operation:'collect_job'}).some(slot=>slot.value===job.value)||productionSlots(player,group,{operation:'finish_equipment'}).some(slot=>slot.value===job.value)||(['saw','yard-fence','pickup'].includes(group.station)&&job.item==='fence')):null;
 if(cards&&!['materials','storage'].includes(fixture)){for(const card of cards)chefTile(overview,card.item,card.label,card.detail,null);if(!cards.length)overview.append(make('p','No active work here.'));return;}
 if(group?.id!=='apiary'){const w=warehouseView(player);overview.append(make('p','Warehouse: '+w.used+' stored + '+w.reserved+' reserved / '+w.capacity+' capacity'),make('p','Available space: '+w.available));for(const [item,qty] of Object.entries(w.stock))chefTile(overview,item,human(item),qty+' stored',null);if(['warehouse','equipment'].includes(group?.id))for(const t of w.tools)chefTile(overview,t.kind,human(t.kind),'NFT #'+t.id+' · '+t.uses+' uses',null);return;}if(!apiary)return;overview.append(make('p','Water: '+apiary.water+'/12 · Hives: '+apiary.hives.length+' · Colonies: '+apiary.colonies.length));if(!apiary.hives.length)overview.append(make('p','No hives yet. Buy a hive to begin.'));for(const h of apiary.slots){const p=make('p','Hive #'+h.hive+(h.colony?' · Colony #'+h.colony:' · Empty'));if(h.status)p.append(make('small','Health '+h.status.health+' · Population '+h.status.population+' · Hunger '+h.status.hunger+' · Thirst '+h.status.thirst+(h.status.sick?' · Needs care':'')+(h.status.ready?' · Honey ready after '+new Date(h.status.ready*1000).toLocaleString():'')+(h.status.waxReady?' · Wax available':'')));overview.append(p);}for(const c of apiary.colonies.filter(c=>!c.hive))overview.append(make('p','Colony #'+c.id+' · Unassigned'));if(apiary.hives.length>6)overview.append(make('small','The compact 3D apiary displays the first six hives. All owned hives are available here.'));}
 function showFields(preserve=false){
  const previous=preserve===true?controls.map(({input})=>input.value):[];
  fields.replaceChildren();controls=[];missingChoice=false;result.textContent='';renderOverview();
  for(const button of activities.children)button.setAttribute('aria-pressed',String(button.dataset.activity===select.value));
  const item=group.rows[Number(select.value)];if(!item)return;
  for(const original of item.fields){
   let f=original;
   const isCrop=['crop_action','field_action'].includes(item.operation),slot=item.operation==='crop_action'?0:Number(controls[0]?.input.value);
   if(isCrop&&(f.label==='Care'||f.label==='Crop')){const choices=cropChoices(player,slot,item.fields.find(x=>x.label==='Crop').options);const options=f.label==='Care'?choices.actions:choices.items;f={...f,options,value:options[0]};}
   if(item.operation==='animal_action'&&f.label==='Feed'){const options=animalFeedChoices(player,Number(controls[0]?.input.value));f={...f,options,value:options[0]};}
   if(item.operation==='cafe_queue'&&f.label==='Meal'){const options=player?.cafe?.open?cafeMenu(player).filter(m=>m.stock>0).map(m=>m.item):[];f={...f,options,value:options[0]};}
   if((item.operation==='create_order'&&f.label==='Item')||(item.operation==='create_barter'&&['Offer item','Requested item'].includes(f.label))){const options=f.label==='Offer item'?commodities.filter(k=>(player?.inventory?.[k]??0)>0):commodities;f={...f,options,value:options.includes(f.value)?f.value:options[0]};}
   if(['npc_buy','npc_sell','npc_quote'].includes(item.operation)&&f.label==='Item'){const options=npcItems(item.operation,player);f={...f,options,value:options.includes(f.value)?f.value:options[0]};}
   const playerLabel=({'Mother NFT ID':'Mother','Father NFT ID':'Father','Colony NFT ID':'Bee colony','Hive NFT ID':'Hive','Empty hive NFT ID':'Empty hive','Tool NFT ID':'Equipment','Lamp NFT ID':'Lamp','Fence NFT ID':'Fence','Cosmetic NFT ID':'Outfit','NFT ID':'Item number','Order ID':'Order number','Barter ID':'Barter number','Queue ID':'Customer','Craftsman address':'Craftsman wallet','Chef address':'Chef wallet'})[f.label]??f.label;
   const label=make('label',playerLabel);let input;
   if(item.operation==='start_breeding'){
    input=make('select');input.required=true;
    const choices=breedingChoices(player,f.label==='Father NFT ID'?Number(controls[0]?.input.value):Number(previous[0]));
    const options=f.label==='Mother NFT ID'?choices.mothers:choices.fathers;
    if(!options.length){const option=make('option','No compatible owned animal');option.value='';input.append(option);missingChoice=true;}
    for(const choice of options){const option=make('option',choice.label);option.value=String(choice.value);input.append(option);}
    const old=Number(previous[f.label==='Mother NFT ID'?0:1]);if(options.some(c=>c.value===old))input.value=String(old);
    if(f.label==='Mother NFT ID')input.onchange=()=>showFields(true);
   }else if(group.id==='apiary'&&['Colony NFT ID','Hive NFT ID','Empty hive NFT ID'].includes(f.label)){
    input=make('select');const choices=apiaryChoices(apiary,item.operation,f.label);input.required=true;
    if(!choices.length){const option=make('option','No available item');option.value='';input.append(option);missingChoice=true;}
    for(const choice of choices){const option=make('option',choice.label);option.value=String(choice.value);input.append(option);}
   }else if(['Field slot','Animal slot','Job slot'].includes(f.label)&&productionSlots(player,group,item)!==null){
    input=make('select');input.required=true;const choices=productionSlots(player,group,item);
    if(!choices.length){const option=make('option','No available slot');option.value='';input.append(option);missingChoice=true;}
    for(const choice of choices){const option=make('option',choice.label+' · '+choice.detail);option.value=String(choice.value);input.append(option);}
   }else if(f.label==='Tool NFT ID'&&['repair_equipment','repair_quote','buy_repair'].includes(item.operation)){
    input=make('select');input.required=true;const choices=ownedTools(player);if(!choices.length){const option=make('option','No owned equipment');option.value='';input.append(option);missingChoice=true;}for(const t of choices){const option=make('option',t.label);option.value=String(t.value);input.append(option);}
   }else if((['npc_buy','npc_sell'].includes(item.operation)&&f.label==='Quoted unit price')||(['cafe_buy','cafe_dine'].includes(item.operation)&&f.label==='Agreed price')){
    input=make('input');input.type='hidden';input.value='0';label.hidden=true;
   }else if(['buy_nft','cancel_nft'].includes(item.operation)&&['Listing nonce','Agreed Coin price'].includes(f.label)){
    input=make('input');input.type='hidden';input.value='0';label.hidden=true;
   }else if(item.operation==='buy_repair'&&['Quoted price','Quote nonce','Quoted uses'].includes(f.label)){
    input=make('input');input.type='hidden';input.value='0';label.hidden=true;
   }else if(['cafe_serve','cafe_cancel'].includes(item.operation)&&f.label==='Queue ID'){
    input=make('select');input.required=true;const choices=cafeTickets(player);if(!choices.length){const option=make('option','No waiting customer');option.value='';input.append(option);missingChoice=true;}for(const q of choices){const option=make('option',q.label+' · '+q.detail);option.value=String(q.value);input.append(option);}
   }else if(item.operation==='cafe_queue'&&f.label==='Agreed price'){
    input=make('input');input.type='number';input.readOnly=true;const price=cafeMenu(player).find(m=>m.item===controls[0]?.input.value)?.price;input.value=String(price??0);if(!price)missingChoice=true;
   }else if(f.options){input=make('select');if(!f.options.length){const o=make('option','No available choice');o.value='';input.append(o);missingChoice=true;}for(const value of f.options){const option=make('option',value.replace(/([a-z])([A-Z])/g,'$1 $2'));option.value=value;input.append(option);}if(f.options.length)input.value=f.value;}
   else{input=make('input');if(f.type==='bool'){input.type='checkbox';input.checked=f.value;}else if(f.type==='u32'||f.type==='u64'){input.type='number';input.min='0';input.max=f.type==='u32'?'4294967295':'9007199254740991';input.step='1';input.value=String(f.value);input.required=true;}else{input.value=f.value;input.required=true;input.autocomplete='off';input.maxLength=f.type==='Address'?56:32;if(f.type==='Symbol')input.pattern='[A-Za-z0-9_]{1,32}';if(f.type==='Address')input.pattern='[GC][A-Z2-7]{55}';}}
   if(preserve===true&&input.tagName==='SELECT'&&Array.from(input.options).some(o=>o.value===previous[controls.length]))input.value=previous[controls.length];
   if((isCrop&&f.label==='Field slot')||(item.operation==='animal_action'&&f.label==='Animal slot')||(item.operation==='cafe_queue'&&f.label==='Meal'))input.onchange=()=>showFields(true);
   if(input.type!=='hidden')input.setAttribute('aria-label',playerLabel);
   label.append(input);fields.append(label);controls.push({input,type:f.type});
   if(f.options&&f.type==='Symbol'&&['Recipe','Product','Equipment','Crop','Meal','Feed','Item','Offer item','Requested item'].includes(f.label)&&!['npc_buy','npc_sell','npc_quote'].includes(item.operation)){
    const picker=make('div'),recipe=['Recipe','Product','Equipment'].includes(f.label)&&['prep','stove','oven','drinks','workshop'].includes(group.id);
    picker.className='stellar-item-picker'+(recipe?' shared-production-picker':'');picker.setAttribute('role','group');picker.setAttribute('aria-label','Choose '+f.label.toLowerCase());
    const sync=()=>{for(const btn of picker.querySelectorAll('button[data-item]')){const selected=btn.dataset.item===input.value;btn.setAttribute('aria-pressed',String(selected));if(recipe)btn.closest('.estate-recipe').dataset.selected=String(selected);}};
    for(const value of f.options){
     const btn=make('button',recipe?'Choose':undefined);btn.type='button';btn.className='game-chip';btn.dataset.item=value;
     btn.onclick=()=>{if(!busy){input.value=value;sync();if(item.operation==='cafe_queue'&&f.label==='Meal')showFields(true);}};
     if(recipe){btn.setAttribute('aria-label','Choose '+human(value));picker.append(createEstateRecipeCard({doc:root.ownerDocument,artFor,item:value,title:human(value),pick:btn,selected:value===input.value}));}
     else{btn.append(artFor(value),make('span',human(value)));picker.append(btn);}
    }
    input.hidden=true;label.after(picker);sync();
   }
  }
  if(['start_job','craft_equipment'].includes(item.operation)){
   const preview=make('button','Check ingredients');preview.type='button';preview.className='game-secondary';preview.onclick=async()=>{
    if(busy||missingChoice)return;const selected=controls[1]?.input.value;
    try{const raw=await read(item.operation==='craft_equipment'?'equipment_recipe':'recipe_terms',[selected]);if(group.rows[Number(select.value)]!==item||controls[1]?.input.value!==selected)return;const view=ingredientView(raw,player);result.textContent=view?['Base time: '+view.seconds+'s',...view.items.map(x=>human(x.item)+': '+x.owned+' / '+x.quantity+(x.owned<x.quantity?' · Missing':'')),view.available?'Ingredients available.':'Gather missing ingredients first.'].join('\n'):'Recipe unavailable.';}
    catch{result.textContent='Unable to verify recipe ingredients.';}
   };fields.append(preview);
  }
  action.textContent=item.read?'Check details':item.operation==='buy_repair'?'Review repair offer':'Review action';setBusy(busy);
 }
 function open(id,point){const base=groupsFor(role,area).find(g=>g.id===id);if(!base)return false;fixture=point??null;const next=scopeStellarFacility(base,fixture);group=next;title.textContent=next.label;const questOpen=id==='quests',noActions=next.rows.length===0;activities.hidden=form.hidden=result.hidden=questOpen||noActions;quest.setContext(player,questOpen);select.replaceChildren();activities.replaceChildren();next.rows.forEach((r,i)=>{const o=make('option',r.label);o.value=String(i);select.append(o);const button=make('button',r.label);button.type='button';button.className='game-chip';button.dataset.activity=String(i);button.onclick=()=>{if(!busy){select.value=String(i);showFields();}};activities.append(button);});for(const button of tabs.children)button.setAttribute('aria-pressed',String(button.dataset.facility===id));showFields();return true;}
 function setBusy(value){busy=value;for(const el of root.querySelectorAll('button,input,select'))el.disabled=value;action.disabled=value||missingChoice||!group?.rows.length;quest.setBusy(value);}
 select.onchange=showFields;
 form.onsubmit=async event=>{
  event.preventDefault();if(busy||missingChoice||!group||!form.reportValidity())return;
  const item=group.rows[Number(select.value)],args=controls.map(({input,type})=>type==='bool'?input.checked:type==='u32'?Number(input.value):type==='u64'?BigInt(input.value):input.value.trim());
  if(item.read){try{const value=await read(item.operation,actorReads.has(item.operation)?[account(),...args]:args);if(item.operation==='repair_quote'){const offer=repairOffer(value,args[0],args[1],player);result.textContent=offer?'Repair: '+offer.price+' Coin · '+offer.uses+' → '+offer.restored+' uses'+(offer.affordable?'':' · Insufficient Coin'):'No available repair offer.';}else if(['recipe_terms','equipment_recipe'].includes(item.operation)){const view=ingredientView(value,player);result.textContent=view?['Base time: '+view.seconds+'s',...view.items.map(x=>human(x.item)+': '+x.owned+' / '+x.quantity)].join('\n'):'Recipe unavailable.';}else result.textContent=pretty(value);}catch{result.textContent='Unable to load details. Refresh and try again.';}return;}
  await submit(item.label,item.operation,['buy_nft','cancel_nft'].includes(item.operation)?args.slice(0,1):args);
 };
 return {setPlayer(nextPlayer){if(player===nextPlayer)return;player=nextPlayer;quest.setContext(player,group?.id==='quests');const next=projectStellarApiary(player?.apiary);const changed=JSON.stringify(next)!==JSON.stringify(apiary);apiary=next;if(group?.id==='apiary'&&changed||group?.rows[Number(select.value)]?.operation==='start_breeding'||['cafe','field','equipment','warehouse','orders','assets','market'].includes(group?.id)||productionSlots(player,group??{},group?.rows[Number(select.value)])!==null)showFields(true);else renderOverview();},setRole(next,nextArea='estate'){if(role===next&&area===nextArea)return;role=next;area=nextArea;tabs.replaceChildren();for(const g of groupsFor(role,area)){const button=make('button',g.label);button.type='button';button.dataset.facility=g.id;button.className='game-chip';button.onclick=()=>open(g.id);tabs.append(button);}open(groupsFor(role,area)[0].id);},open,setBusy};
}
