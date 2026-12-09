// World Full presentation accepts only decoded canonical portfolio/market shapes.
// This module does not fetch, sign, mutate balances or enable deployment flags.
// A null snapshot is unavailable, not an empty account.
const species={hen:{label:"Hen",produce:"Eggs",feed:"1 corn",max:3},cow:{label:"Cow",produce:"Milk + fertilizer",feed:"2 corn",max:3}};
function node(doc,tag,text="",className=""){const n=doc.createElement(tag);if(text)n.textContent=text;if(className)n.className=className;return n;}
function artwork(doc,kind){const n=node(doc,"img");n.src="./assets/nft/"+kind+".svg";n.alt="";n.width=48;n.height=48;return n;}
function notice(doc,text){return node(doc,"p",text,"animal-state-note");}
function action(doc,text){const b=node(doc,"button",text,"animal-care-action");b.type="button";b.disabled=true;b.title="World Full transaction integration is not active";return b;}
export function animalPhase(asset,now){
 if(asset.price>0)return asset.deadline<=now?"Listing expired":"Listed";
 if(asset.ready===0)return "Needs feed";
 return asset.ready<=now?"Ready to collect":"Producing";
}
export function renderCanonicalBarn(root,portfolio,{now=Math.floor(Date.now()/1000),kind:filter=null,onCare=null,corn=0,slotIndex=null,careZone=null}={}){
 const doc=root.ownerDocument;root.replaceChildren();
 const known=portfolio?.claimed===true;
 if(!known)root.append(notice(doc,portfolio?.claimed===false?"Claim your World Full farm to begin.":"Barn layout preview. Ownership unavailable until World Full is active."));
 const owned=known?portfolio.assets.filter(a=>a.collection==="GH_ASSET"&&Object.hasOwn(species,a.kind)):[];
 for(const kind of filter?[filter]:["hen","cow"]){
  const info=species[kind],list=owned.filter(a=>a.kind===kind),section=node(doc,"section","","barn-pen"),head=node(doc,"div","","barn-pen-heading");
  head.append(node(doc,"strong",kind==="hen"?"Chicken coop":"Cow shed"),node(doc,"small",known?list.length+" / "+info.max:info.max+" slots (preview)"));section.append(head);
  const grid=node(doc,"div","","barn-slots");
  for(let i=0;i<(slotIndex===null?info.max:6);i++){
   if(slotIndex!==null&&i!==slotIndex)continue;
   const a=list[i],slot=node(doc,"article","","barn-slot");
   if(!a){
    slot.classList.add("barn-slot-unassigned");
    slot.append(artwork(doc,kind),node(doc,"small",known?"Empty stall":"Slot "+(i+1)));
   }else{
    slot.dataset.assetId=String(a.id);
    const phase=animalPhase(a,now);slot.append(artwork(doc,kind),node(doc,"strong",info.label+" #"+a.id),node(doc,"small",phase,"animal-phase"));
    if(phase==="Producing"){const s=Math.max(0,a.ready-now);slot.append(node(doc,"small",Math.floor(s/60)+":"+String(s%60).padStart(2,"0")+" est."));}
    else if(phase==="Ready to collect"){const b=action(doc,kind==="cow"&&careZone!==null?"Collect milk + manure":"Collect");if(onCare&&(kind==="cow"?careZone!=="front":careZone===null||careZone==="eggs")){b.disabled=false;b.title="Approve in Adena";b.onclick=()=>onCare(kind==="hen"?"CollectHen":"CollectCow",a.id);}slot.append(b);if(kind==="cow"&&careZone==="front")slot.append(node(doc,"small","Use the rear service aisle to collect."));}
    else if(phase==="Needs feed"){const b=action(doc,"Feed");if(onCare&&(kind==="cow"?careZone!=="rear":careZone===null||careZone==="feed")){b.disabled=corn<(kind==="hen"?1:2);b.title=b.disabled?"Not enough corn":"Approve in Adena";b.onclick=()=>onCare(kind==="hen"?"FeedHen":"FeedCow",a.id);}slot.append(b);if(!onCare)slot.append(action(doc,"List"));}
    else slot.append(action(doc,phase==="Listed"?"Cancel listing":"Expire listing"));
   }
   grid.append(slot);
  }
  section.append(grid);root.append(section);
 }
 if(known)root.append(notice(doc,onCare?"Animal care uses live ownership; listed animals remain locked. Trade at the village exchange.":"Preview of care controls. Transactions remain locked; contract capacity and eligibility checks are authoritative."));
}
export function renderCanonicalAnimalMarket(root,page,{kind="all",now=Math.floor(Date.now()/1000)}={}){
 const doc=root.ownerDocument;root.replaceChildren();
 if(page===null){const empty=node(doc,"div","","animal-market-empty"),icon=artwork(doc,kind==="cow"?"cow":"hen"),copy=node(doc,"div","","animal-market-copy");copy.append(node(doc,"strong","Trading unavailable"),node(doc,"p",(kind==="hen"?"Hen":kind==="cow"?"Cow":"Animal")+" offers will be available after World Full is active. No listings loaded."));empty.append(icon,copy);root.append(empty);return;}
 const rows=page.rows.filter(a=>a.collection==="Asset"&&Object.hasOwn(species,a.kind)&&(kind==="all"||kind===a.kind));
 if(!rows.length)root.append(notice(doc,"No matching offers on this page."));
 for(const a of rows){
  const card=node(doc,"article","","animal-offer");card.dataset.assetId=String(a.id);
  const text=node(doc,"div","","animal-offer-copy"),seller=node(doc,"small","Seller "+a.owner.slice(0,9)+"…");seller.title=a.owner;
  text.append(node(doc,"strong",species[a.kind].label+" #"+a.id),seller,node(doc,"small",a.deadline<=now?"Expired. Refresh offers.":"Listed for sale","animal-listing-state"),node(doc,"strong",a.price+" Coin","offer-price"));
  card.append(artwork(doc,a.kind),text,action(doc,"Buy"));root.append(card);
 }
 if(page.next)root.append(notice(doc,"More IDs remain to scan. Empty pages do not mean the entire market is empty."));
 root.append(notice(doc,"Read-only preview; purchase and listing actions are locked."));
}
