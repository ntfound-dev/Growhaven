import {ranchFeedRecipes,ranchFeedLimit,livestockFeeds} from "../../chain/ranch-production-v013.mjs";
import {marketArt} from "../../market/market-art.mjs";
const human=s=>s.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
export function mountRanchProduction({root,production,inventory,free,now,submit,station=null}){
 const doc=root.ownerDocument;
 const add=(parent,tag,text,cls)=>{const e=doc.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.append(e);return e;};
 const section=title=>{const s=add(root,"section","","barn-pen ranch-production-panel");add(s,"strong",title,"ranch-station-heading");return s;};
 const art=(parent,item)=>{const img=add(parent,"img","","ranch-item-art");img.src=marketArt(item);img.alt="";return img;};
 const stockRow=(parent,item,count)=>{const row=add(parent,"div","","ranch-stock-item");art(row,item);const copy=add(row,"div","","ranch-stock-copy");add(copy,"small",human(item));add(copy,"strong",String(count));return row;};
 const stockList=(parent,entries)=>{const list=add(parent,"div","","ranch-stock-list");for(const [item,count] of entries)stockRow(list,item,count);return list;};
 const resultRow=(parent,item)=>{const row=add(parent,"div","","ranch-output");const img=art(row,item),copy=add(row,"div","","ranch-stock-copy");add(copy,"small","Output");const value=add(copy,"strong","");const hint=add(copy,"small","");return {img,value,hint};};
 const amountRow=(parent,item,count,label)=>{const row=add(parent,"div","","ranch-amount-row");art(row,item);const copy=add(row,"div","","ranch-stock-copy");add(copy,"strong",human(item));add(copy,"small",count+" stored");const picker=select(row,label,0,Math.min(6,count));picker.value="0";picker.disabled=count===0;return picker;};
 const grid=s=>add(s,"div","","ranch-care-grid");
 const act=(p,label,action,args,disabled=false,primary=false)=>{const b=add(p,"button",label,"animal-care-action"+(primary?" ranch-primary":""));b.type="button";b.disabled=disabled;b.onclick=()=>{if(!b.disabled)submit({action,args});};return b;};
 const select=(p,label,min,max)=>{const s=add(p,"select","");s.setAttribute("aria-label",label);for(let i=min;i<=max;i++){const o=add(s,"option",String(i));o.value=String(i);}return s;};
 const feed=station!=="compost"?section("Feed mill"):null,compost=station!=="feedMill"?section("Compost station"):null;
 if(!production){if(feed)add(feed,"p","Feed mill unavailable. Reopen to refresh.");if(compost)add(compost,"p","Compost station unavailable. Reopen to refresh.");return;}
 const {feed:f,compost:c}=production,stock={...inventory,...f.stock};
 if(feed){add(feed,"h3","Feed in storage");stockList(feed,Object.entries(f.stock));
 if(f.ready){const result=resultRow(feed,f.kind);result.value.textContent=f.amount+" "+human(f.kind).toLowerCase();result.hint.textContent=now>=f.ready?(free<f.amount?"Warehouse full":"Ready to collect"):"Ready at "+new Date(f.ready*1000).toLocaleTimeString();act(grid(feed),"Collect feed","CollectRanchFeed",[],now<f.ready||free<f.amount,true);}
 else{
  // One recipe selection and one main action, like the Farmer crop picker.
  add(feed,"h3","Prepare feed");const recipes=Object.entries(ranchFeedRecipes),picker=add(feed,"select","");picker.setAttribute("aria-label","Feed recipe");
  for(const [kind] of recipes){const o=add(picker,"option",human(kind));o.value=kind;}
  picker.value=recipes.find(([kind])=>ranchFeedLimit(kind,stock)>0)?.[0]??recipes[0][0];
  const details=add(feed,"div","","ranch-production-recipe"),ingredients=add(details,"div","","ranch-ingredient-list");add(details,"h3","Batch size");const qty=select(details,"Feed batches",1,3),result=resultRow(details,recipes[0][0]),b=act(grid(details),"Process feed","StartRanchFeed",[],true,true);
  const update=()=>{const kind=picker.value,recipe=ranchFeedRecipes[kind],limit=ranchFeedLimit(kind,stock);if(!recipe){b.disabled=true;return;}
   const previous=Number(qty.value);qty.replaceChildren();for(let i=1;i<=Math.max(1,limit);i++){const o=add(qty,"option",String(i)+" batch"+(i===1?"":"es"));o.value=String(i);}qty.value=String(Math.max(1,Math.min(previous||1,limit||1)));qty.disabled=!limit;
   const count=Number(qty.value);ingredients.replaceChildren();for(const [item,n] of Object.entries(recipe.inputs)){const row=add(ingredients,"div","","ranch-ingredient");art(row,item);add(row,"span",human(item));add(row,"strong",(Number(stock[item])||0)+" / "+n*count);}
   result.img.src=marketArt(kind);result.value.textContent=count*recipe.output+" "+human(kind).toLowerCase();result.hint.textContent=limit?recipe.seconds+" sec base time":"Missing ingredients";b.disabled=!limit;b.textContent="Process "+human(kind).toLowerCase();
  };
  picker.onchange=qty.onchange=update;update();b.onclick=()=>{const kind=picker.value,n=Number(qty.value);if(!b.disabled&&Number.isInteger(n)&&n>=1&&n<=ranchFeedLimit(kind,stock))submit({action:"StartRanchFeed",args:[kind,n]});};
 }
 }
 if(!compost)return;
 add(compost,"h3","Stored materials");stockList(compost,[["henManure",c.hen],["cowManure",c.cow],["fertilizer",c.fertilizer]]);
 for(const [kind,count] of [["henManure",c.pendingHen],["cowManure",c.pendingCow]])if(count){const n=Math.min(count,6,Math.max(0,free));act(grid(compost),"Collect "+n+" "+human(kind)+" ("+count+" pending)","CollectManure",[kind,n],n<1);}
 if(c.ready){const result=resultRow(compost,"fertilizer");result.value.textContent=c.amount+" fertilizer";result.hint.textContent=now>=c.ready?(free<c.amount?"Warehouse full":"Ready to collect"):"Ready at "+new Date(c.ready*1000).toLocaleTimeString();act(grid(compost),"Collect fertilizer","CollectCompost",[],now<c.ready||free<c.amount,true);}
 else{add(compost,"h3","Choose materials");const hen=amountRow(compost,"henManure",c.hen,"Hen manure amount"),cow=amountRow(compost,"cowManure",c.cow,"Cow manure amount"),result=resultRow(compost,"fertilizer"),b=act(grid(compost),"Start compost","StartCompost",[],true,true);const change=()=>{const sum=Number(hen.value)+Number(cow.value);b.disabled=sum<1||sum>6;result.value.textContent=sum+" fertilizer";result.hint.textContent=sum>6?"Maximum 6 per batch":sum<1?"Choose 1–6 manure":"60 seconds";};hen.onchange=cow.onchange=change;change();b.onclick=()=>{const h=Number(hen.value),w=Number(cow.value);if(!b.disabled&&Number.isInteger(h)&&Number.isInteger(w)&&h>=0&&w>=0&&h<=c.hen&&w<=c.cow&&h+w>=1&&h+w<=6)submit({action:"StartCompost",args:[h,w]});};}
}
export function mountLivestockFeed({parent,kind,id,stock,disabled,submit}){
 const doc=parent.ownerDocument,terms=livestockFeeds[kind];if(!terms)return;
 const select=doc.createElement("select");select.setAttribute("aria-label","Feed for animal "+id);parent.append(select);
 const available=Object.entries(terms).filter(([item,qty])=>Number(stock?.[item])>=qty);
 for(const [item,qty] of available){const o=doc.createElement("option");o.value=item;o.textContent=human(item)+" × "+qty+" ("+stock[item]+" in bag)";select.append(o);}
 const b=doc.createElement("button");b.type="button";b.className="animal-care-action";b.dataset.careAction="FeedLivestock";b.textContent=available.length?"Feed animal":"No suitable feed";b.disabled=disabled||!available.length;select.disabled=b.disabled;parent.append(b);b.onclick=()=>{if(!b.disabled&&available.some(([item])=>item===select.value))submit({action:"FeedLivestock",args:[id,select.value]});};
}
