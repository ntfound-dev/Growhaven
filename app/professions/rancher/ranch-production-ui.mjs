import {ranchFeedRecipes,ranchFeedLimit,livestockFeeds} from "../../chain/ranch-production-v013.mjs";
const human=s=>s.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
export function mountRanchProduction({root,production,inventory,free,now,submit,station=null}){
 const doc=root.ownerDocument;
 const add=(parent,tag,text,cls)=>{const e=doc.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.append(e);return e;};
 const section=title=>{const s=add(root,"section","","barn-pen");add(s,"strong",title);return s;};
 const grid=s=>add(s,"div","","ranch-care-grid");
 const act=(p,label,action,args,disabled=false,primary=false)=>{const b=add(p,"button",label,"animal-care-action"+(primary?" ranch-primary":""));b.type="button";b.disabled=disabled;b.onclick=()=>{if(!b.disabled)submit({action,args});};return b;};
 const select=(p,label,min,max)=>{const s=add(p,"select","");s.setAttribute("aria-label",label);for(let i=min;i<=max;i++){const o=add(s,"option",String(i));o.value=String(i);}return s;};
 const feed=station!=="compost"?section("Feed mill"):null,compost=station!=="feedMill"?section("Compost station"):null;
 if(!production){if(feed)add(feed,"p","Feed mill unavailable. Reopen to refresh.");if(compost)add(compost,"p","Compost station unavailable. Reopen to refresh.");return;}
 const {feed:f,compost:c}=production,stock={...inventory,...f.stock};
 if(feed){add(feed,"p",Object.keys(ranchFeedRecipes).map(k=>human(k)+": "+f.stock[k]).join(" · "),"animal-state-note");
 if(f.ready){add(feed,"p",human(f.kind)+" × "+f.amount+" · "+(now>=f.ready?"Ready to collect":new Date(f.ready*1000).toLocaleTimeString()),"ranch-production-state");act(grid(feed),"Collect feed","CollectRanchFeed",[],now<f.ready||free<f.amount,true);}
 else{
  // One recipe selection and one main action, like the Farmer crop picker.
  const recipes=Object.entries(ranchFeedRecipes),picker=add(feed,"select","");picker.setAttribute("aria-label","Feed recipe");
  for(const [kind] of recipes){const o=add(picker,"option",human(kind));o.value=kind;}
  picker.value=recipes.find(([kind])=>ranchFeedLimit(kind,stock)>0)?.[0]??recipes[0][0];
  const details=add(feed,"div","","ranch-production-recipe"),ingredients=add(details,"p","","animal-state-note"),qty=select(details,"Feed batches",1,3),result=add(details,"p","","animal-state-note"),b=act(grid(details),"Process feed","StartRanchFeed",[],true,true);
  const update=()=>{const kind=picker.value,recipe=ranchFeedRecipes[kind],limit=ranchFeedLimit(kind,stock);if(!recipe){b.disabled=true;return;}
   const previous=Number(qty.value);qty.replaceChildren();for(let i=1;i<=Math.max(1,limit);i++){const o=add(qty,"option",String(i)+" batch"+(i===1?"":"es"));o.value=String(i);}qty.value=String(Math.max(1,Math.min(previous||1,limit||1)));qty.disabled=!limit;
   const count=Number(qty.value);ingredients.textContent=Object.entries(recipe.inputs).map(([item,n])=>human(item)+" "+(Number(stock[item])||0)+"/"+n*count).join(" · ");result.textContent=limit?count*recipe.output+" "+human(kind).toLowerCase()+" · "+recipe.seconds+" sec base time":"Missing ingredients";b.disabled=!limit;b.textContent="Process "+human(kind).toLowerCase();
  };
  picker.onchange=qty.onchange=update;update();b.onclick=()=>{const kind=picker.value,n=Number(qty.value);if(!b.disabled&&Number.isInteger(n)&&n>=1&&n<=ranchFeedLimit(kind,stock))submit({action:"StartRanchFeed",args:[kind,n]});};
 }
 }
 if(!compost)return;
 add(compost,"p","Stored: "+c.hen+" hen manure · "+c.cow+" cow manure · "+c.fertilizer+" fertilizer","animal-state-note");
 for(const [kind,count] of [["henManure",c.pendingHen],["cowManure",c.pendingCow]])if(count){const n=Math.min(count,6,Math.max(0,free));act(grid(compost),"Collect "+n+" "+human(kind)+" ("+count+" pending)","CollectManure",[kind,n],n<1);}
 if(c.ready){add(compost,"p",c.amount+" fertilizer · "+(now>=c.ready?"Ready to collect":new Date(c.ready*1000).toLocaleTimeString()),"ranch-production-state");act(grid(compost),"Collect fertilizer","CollectCompost",[],now<c.ready||free<c.amount,true);}
 else{add(compost,"p","Combine 1–6 manure into fertilizer · 60 sec.","animal-state-note");const hen=select(compost,"Hen manure amount",0,Math.min(6,c.hen)),cow=select(compost,"Cow manure amount",0,Math.min(6,c.cow)),b=act(grid(compost),"Start compost","StartCompost",[],true,true);const change=()=>{const sum=Number(hen.value)+Number(cow.value);b.disabled=sum<1||sum>6;};hen.onchange=cow.onchange=change;b.onclick=()=>{if(!b.disabled)submit({action:"StartCompost",args:[Number(hen.value),Number(cow.value)]});};}
}
export function mountLivestockFeed({parent,kind,id,stock,disabled,submit}){
 const doc=parent.ownerDocument,terms=livestockFeeds[kind];if(!terms)return;
 const select=doc.createElement("select");select.setAttribute("aria-label","Feed for animal "+id);parent.append(select);
 const available=Object.entries(terms).filter(([item,qty])=>Number(stock?.[item])>=qty);
 for(const [item,qty] of available){const o=doc.createElement("option");o.value=item;o.textContent=human(item)+" × "+qty+" ("+stock[item]+" in bag)";select.append(o);}
 const b=doc.createElement("button");b.type="button";b.className="animal-care-action";b.dataset.careAction="FeedLivestock";b.textContent=available.length?"Feed animal":"No suitable feed";b.disabled=disabled||!available.length;select.disabled=b.disabled;parent.append(b);b.onclick=()=>{if(!b.disabled&&available.some(([item])=>item===select.value))submit({action:"FeedLivestock",args:[id,select.value]});};
}
