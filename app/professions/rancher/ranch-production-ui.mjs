import {ranchFeedRecipes,ranchFeedLimit,livestockFeeds} from "../../chain/ranch-production-v013.mjs";
import {marketArt} from "../../market/market-art.mjs";
import {productionTime} from "./ranch-care-view.mjs";
const human=s=>s.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
export function refreshProductionTimers(root,now){
 for(const row of root.querySelectorAll("[data-production-ready]")){
  const ready=Number(row.dataset.productionReady),full=row.dataset.productionFull==="true";
  const hint=row.querySelector(".ranch-production-countdown"),button=row.querySelector("button");
  if(!Number.isSafeInteger(ready)||ready<=0||!hint||!button)continue;
  const label=now<ready?productionTime(ready,now):full?"Warehouse full":"Ready to collect";
  if(hint.textContent!==label)hint.textContent=label;button.disabled=now<ready||full;
 }
}
export function mountRanchProduction({root,production,inventory,free,now,submit,station=null}){
 const doc=root.ownerDocument;
 const add=(parent,tag,text,cls)=>{const e=doc.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.append(e);return e;};
 const section=title=>{const s=add(root,"section","","barn-pen ranch-production-panel");add(s,"strong",title,"ranch-station-heading");return s;};
 const art=(parent,item)=>{const img=add(parent,"img","","ranch-item-art");img.src=marketArt(item);img.alt="";return img;};
 const stockRow=(parent,item,count)=>{const row=add(parent,"div","","ranch-stock-item");art(row,item);const copy=add(row,"div","","ranch-stock-copy");add(copy,"small",human(item));add(copy,"strong",String(count));return row;};
 const stockList=(parent,entries)=>{const list=add(parent,"div","","ranch-stock-list");for(const [item,count] of entries)stockRow(list,item,count);return list;};
 const resultRow=(parent,item)=>{const row=add(parent,"div","","ranch-output");const img=art(row,item),copy=add(row,"div","","ranch-stock-copy");add(copy,"small","Output");const value=add(copy,"strong","");const hint=add(copy,"small","");return {img,value,hint};};
 const amountRow=(parent,item,count,label)=>{const row=add(parent,"div","","ranch-amount-row");art(row,item);const copy=add(row,"div","","ranch-stock-copy");add(copy,"strong",human(item));add(copy,"small",count+" stored");return stepper(row,label,0,0,Math.min(6,count));};
 const grid=s=>add(s,"div","","ranch-care-grid");
 const act=(p,label,action,args,disabled=false,primary=false)=>{const b=add(p,"button",label,"animal-care-action"+(primary?" ranch-primary":""));b.type="button";b.disabled=disabled;b.onclick=()=>{if(!b.disabled)submit({action,args});};return b;};
 const stepper=(parent,label,initial,min,max)=>{
  const row=add(parent,"div","","ranch-stepper");row.setAttribute("role","group");row.setAttribute("aria-label",label);
  const minus=add(row,"button","−"),out=add(row,"output",""),plus=add(row,"button","+");
  minus.type=plus.type="button";minus.setAttribute("aria-label","Decrease "+label);plus.setAttribute("aria-label","Increase "+label);
  let value=initial,limit=max;const control={get value(){return value;},onchange:null,setMax(n){limit=Math.max(min,n);value=Math.max(min,Math.min(limit,value));draw();}};
  function draw(){out.textContent=String(value);minus.disabled=value<=min;plus.disabled=value>=limit;}
  minus.onclick=()=>{if(value>min){value--;draw();control.onchange?.();}};
  plus.onclick=()=>{if(value<limit){value++;draw();control.onchange?.();}};
  draw();return control;
 };
 const pending=(parent,item,count,ready,label,action)=>{
  const area=add(parent,"div","","ranch-production-pending");area.dataset.productionReady=String(ready);area.dataset.productionFull=String(free<count);
  const result=resultRow(area,item);result.value.textContent=count+" "+human(item).toLowerCase();result.hint.className="ranch-production-countdown";result.hint.textContent=now<ready?productionTime(ready,now):free<count?"Warehouse full":"Ready to collect";
  act(grid(area),label,action,[],now<ready||free<count,true);
 };
 const feed=station!=="compost"?section("Feed mill"):null,compost=station!=="feedMill"?section("Compost station"):null;
 if(!production){if(feed)add(feed,"p","Feed mill unavailable. Reopen to refresh.");if(compost)add(compost,"p","Compost station unavailable. Reopen to refresh.");return;}
 const {feed:f,compost:c}=production,stock={...inventory,...f.stock};
 if(feed){
 if(f.ready){add(feed,"h3","Feed in storage");stockList(feed,Object.entries(f.stock));pending(feed,f.kind,f.amount,f.ready,"Collect feed","CollectRanchFeed");}
 else{
  add(feed,"h3","Choose feed");
  const recipes=Object.entries(ranchFeedRecipes),tiles=add(feed,"div","","ranch-stock-list ranch-recipe-tiles");
  let kind=recipes.find(([key])=>ranchFeedLimit(key,stock)>0)?.[0]??recipes[0][0];
  const buttons=recipes.map(([key])=>{
   const tile=add(tiles,"button","","ranch-stock-item ranch-recipe-tile");tile.type="button";tile.setAttribute("aria-label","Choose "+human(key));
   art(tile,key);add(tile,"small",human(key));add(tile,"strong",String(f.stock[key]));tile.onclick=()=>{kind=key;update();};return [key,tile];
  });
  const details=add(feed,"div","","ranch-production-recipe"),ingredients=add(details,"div","","ranch-ingredient-list");add(details,"h3","Batch size");const qty=stepper(details,"feed batches",1,1,3),result=resultRow(details,kind),button=act(grid(details),"Process feed","StartRanchFeed",[],true,true);
  function update(){
   const recipe=ranchFeedRecipes[kind],limit=ranchFeedLimit(kind,stock);qty.setMax(limit);
   for(const [key,tile] of buttons)tile.setAttribute("aria-pressed",String(kind===key));
   const count=qty.value;ingredients.replaceChildren();
   for(const [item,n] of Object.entries(recipe.inputs)){const row=add(ingredients,"div","","ranch-ingredient");art(row,item);add(row,"span",human(item));const have=Number(stock[item])||0,need=n*count;add(row,"strong",have+" / "+need,have<need?"ranch-insufficient":"");}
   result.img.src=marketArt(kind);result.value.textContent=count*recipe.output+" "+human(kind).toLowerCase();
   result.hint.textContent=limit?recipe.seconds*count+" seconds":"Missing ingredients";button.disabled=!limit;button.textContent="Process "+human(kind).toLowerCase();
  }
  qty.onchange=update;update();
  button.onclick=()=>{const n=qty.value;if(!button.disabled&&Number.isInteger(n)&&n>=1&&n<=ranchFeedLimit(kind,stock))submit({action:"StartRanchFeed",args:[kind,n]});};
 }
 }
 if(!compost)return;
 add(compost,"h3","Stored materials");stockList(compost,[["henManure",c.hen],["cowManure",c.cow],["fertilizer",c.fertilizer]]);
 for(const [kind,count] of [["henManure",c.pendingHen],["cowManure",c.pendingCow]])if(count){const n=Math.min(count,6,Math.max(0,free));act(grid(compost),"Collect "+n+" "+human(kind)+" ("+count+" pending)","CollectManure",[kind,n],n<1);}
 if(c.ready){pending(compost,"fertilizer",c.amount,c.ready,"Collect fertilizer","CollectCompost");}
 else{add(compost,"h3","Choose materials");const hen=amountRow(compost,"henManure",c.hen,"Hen manure amount"),cow=amountRow(compost,"cowManure",c.cow,"Cow manure amount"),result=resultRow(compost,"fertilizer"),b=act(grid(compost),"Start compost","StartCompost",[],true,true);const change=()=>{hen.setMax(Math.min(c.hen,6-cow.value));cow.setMax(Math.min(c.cow,6-hen.value));const sum=hen.value+cow.value;b.disabled=sum<1||sum>6;result.value.textContent=sum+" fertilizer";result.hint.textContent=sum<1?"Choose 1–6 manure":"60 seconds · "+sum+"/6 materials";};hen.onchange=cow.onchange=change;change();b.onclick=()=>{const h=Number(hen.value),w=Number(cow.value);if(!b.disabled&&Number.isInteger(h)&&Number.isInteger(w)&&h>=0&&w>=0&&h<=c.hen&&w<=c.cow&&h+w>=1&&h+w<=6)submit({action:"StartCompost",args:[h,w]});};}
}
export function mountLivestockFeed({parent,kind,id,stock,disabled,submit}){
 const doc=parent.ownerDocument,terms=livestockFeeds[kind];if(!terms)return;
 const select=doc.createElement("select");select.setAttribute("aria-label","Feed for animal "+id);parent.append(select);
 const available=Object.entries(terms).filter(([item,qty])=>Number(stock?.[item])>=qty);
 for(const [item,qty] of available){const o=doc.createElement("option");o.value=item;o.textContent=human(item)+" × "+qty+" ("+stock[item]+" in bag)";select.append(o);}
 const b=doc.createElement("button");b.type="button";b.className="animal-care-action";b.dataset.careAction="FeedLivestock";b.textContent=available.length?"Feed animal":"No suitable feed";b.disabled=disabled||!available.length;select.disabled=b.disabled;parent.append(b);b.onclick=()=>{if(!b.disabled&&available.some(([item])=>item===select.value))submit({action:"FeedLivestock",args:[id,select.value]});};
}
