import {ranchFeedRecipes,ranchFeedLimit,livestockFeeds} from "../../chain/ranch-production-v013.mjs";
const human=s=>s.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
export function mountRanchProduction({root,production,inventory,free,now,submit,station=null}){
 const doc=root.ownerDocument;
 const add=(parent,tag,text,cls)=>{const e=doc.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.append(e);return e;};
 const section=title=>{const s=add(root,"section","","barn-pen");add(s,"strong",title);return s;};
 const grid=s=>add(s,"div","","ranch-care-grid");
 const act=(p,label,action,args,disabled=false)=>{const b=add(p,"button",label,"animal-care-action");b.type="button";b.disabled=disabled;b.onclick=()=>{if(!b.disabled)submit({action,args});};return b;};
 const select=(p,label,min,max)=>{const s=add(p,"select","");s.setAttribute("aria-label",label);for(let i=min;i<=max;i++){const o=add(s,"option",String(i));o.value=String(i);}return s;};
 const feed=station!=="compost"?section("Feed mill"):null,compost=station!=="feedMill"?section("Compost station"):null;
 if(!production){if(feed)add(feed,"p","Feed mill unavailable. Reopen to refresh.");if(compost)add(compost,"p","Compost station unavailable. Reopen to refresh.");return;}
 const {feed:f,compost:c}=production,stock={...inventory,...f.stock};
 if(feed){add(feed,"p",Object.keys(ranchFeedRecipes).map(k=>human(k)+": "+f.stock[k]).join(" · "),"animal-state-note");
 if(f.ready){add(feed,"p",human(f.kind)+" × "+f.amount+" · "+(now>=f.ready?"Ready to collect":new Date(f.ready*1000).toLocaleTimeString()),"ranch-production-state");act(grid(feed),"Collect feed","CollectRanchFeed",[],now<f.ready||free<f.amount);}
 else for(const [kind,recipe] of Object.entries(ranchFeedRecipes)){const card=add(feed,"div","","ranch-production-recipe"),limit=ranchFeedLimit(kind,stock);add(card,"strong",human(kind));add(card,"p",Object.entries(recipe.inputs).map(([k,n])=>n+" "+human(k)).join(" + ")+" → "+recipe.output+" · "+recipe.seconds+" sec","animal-state-note");const qty=select(card,human(kind)+" batches",1,Math.max(1,limit));qty.disabled=!limit;const b=act(grid(card),"Process feed","StartRanchFeed",[],!limit);b.onclick=()=>{const n=Number(qty.value);if(!b.disabled&&n>=1&&n<=limit)submit({action:"StartRanchFeed",args:[kind,n]});};}
 }
 if(!compost)return;
 add(compost,"p","Stored: "+c.hen+" hen manure · "+c.cow+" cow manure · "+c.fertilizer+" fertilizer","animal-state-note");
 for(const [kind,count] of [["henManure",c.pendingHen],["cowManure",c.pendingCow]])if(count){const n=Math.min(count,6,Math.max(0,free));act(grid(compost),"Collect "+n+" "+human(kind)+" ("+count+" pending)","CollectManure",[kind,n],n<1);}
 if(c.ready){add(compost,"p",c.amount+" fertilizer · "+(now>=c.ready?"Ready to collect":new Date(c.ready*1000).toLocaleTimeString()),"ranch-production-state");act(grid(compost),"Collect fertilizer","CollectCompost",[],now<c.ready||free<c.amount);}
 else{add(compost,"p","Combine 1–6 manure into fertilizer · 60 sec.","animal-state-note");const hen=select(compost,"Hen manure amount",0,Math.min(6,c.hen)),cow=select(compost,"Cow manure amount",0,Math.min(6,c.cow)),b=act(grid(compost),"Start compost","StartCompost",[],true);const change=()=>{const sum=Number(hen.value)+Number(cow.value);b.disabled=sum<1||sum>6;};hen.onchange=cow.onchange=change;b.onclick=()=>{if(!b.disabled)submit({action:"StartCompost",args:[Number(hen.value),Number(cow.value)]});};}
}
export function mountLivestockFeed({parent,kind,id,stock,disabled,submit}){
 const doc=parent.ownerDocument,terms=livestockFeeds[kind];if(!terms)return;
 const select=doc.createElement("select");select.setAttribute("aria-label","Feed for animal "+id);parent.append(select);
 const available=Object.entries(terms).filter(([item,qty])=>Number(stock?.[item])>=qty);
 for(const [item,qty] of available){const o=doc.createElement("option");o.value=item;o.textContent=human(item)+" × "+qty+" ("+stock[item]+" in bag)";select.append(o);}
 const b=doc.createElement("button");b.type="button";b.className="animal-care-action";b.dataset.careAction="FeedLivestock";b.textContent=available.length?"Feed animal":"No suitable feed";b.disabled=disabled||!available.length;select.disabled=b.disabled;parent.append(b);b.onclick=()=>{if(!b.disabled&&available.some(([item])=>item===select.value))submit({action:"FeedLivestock",args:[id,select.value]});};
}
