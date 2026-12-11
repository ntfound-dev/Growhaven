import {createNftMarket} from "../chain/nft-market.mjs";
import {readNftPortfolio} from "../chain/nft-portfolio.mjs";
import {ASSET_CATALOG} from "./asset-catalog.mjs";
const kinds={Asset:"Animals",Property:"Land & buildings",Tool:"Tools",Vehicle:"Vehicles"};
const map={GH_ASSET:"Asset",GH_PROPERTY:"Property",GH_TOOL:"Tool",GH_VEHICLE:"Vehicle"};
export function mountNftMarket({doc=document,trading,market=createNftMarket(),readPortfolio=readNftPortfolio}){
 const root=doc.getElementById("village-collection"),initial=new URLSearchParams(location.search).get("collection");
 let active=false,view="market",collection=Object.hasOwn(kinds,initial)?initial:"Asset",rows=[],inventory=[],next=0,loading=false,loaded=false,error="",account=null,lastData=null,version=0,listing=null,writing=false;
 const make=(tag,cls,txt)=>{const x=doc.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x;};
 const button=(label,fn,disabled=false)=>{const b=make("button","",label);b.type="button";b.disabled=disabled;b.onclick=fn;return b;};
 const state=()=>trading.state();
 const canWrite=()=>{const s=state();return market.available&&!!s.scope&&!!s.data?.inventory.claimed&&!s.busy&&!s.pending&&!loading&&!writing;};
 const artFor=(c,kind)=>ASSET_CATALOG.find(x=>x.kind===(c==="Asset"?kind:c==="Property"?kind==="land"?"land":"facility":c.toLowerCase()));
 function card(c,item){const art=artFor(c,item.kind),a=make("article","asset-entry"),im=make("img","asset-art"),b=make("div","asset-entry-copy");if(art){im.src=art.image;im.alt="";im.loading="lazy";a.append(im);}b.append(make("strong","",art?.name??kinds[c]),make("small","","#"+item.id+(item.uses?" · "+item.uses+"/10 durability":"")+(c==="Property"&&item.kind!=="land"?" · "+item.kind:"")));a.append(b);return {a,b};}
 async function load(start=1){
  if(loading)return;const id=++version,selected=view,c=collection,s=state(),who=s.scope?.account;loading=true;error="";draw();
  try{
   if(selected==="market"){const p=await market.page(c,start);if(id===version){rows=p.rows;next=p.next;}}
   else if(selected==="owned"&&who){const p=await readPortfolio(who);const values=await Promise.all(p.assets.map(async item=>{try{const l=await market.listing(map[item.collection],item.id);return l?.owner===who?{...item,...l,collection:item.collection}:{...item,listingUnknown:true};}catch{return {...item,listingUnknown:true};}}));if(id===version&&state().scope?.account===who)inventory=values;}
  }catch{if(id===version)error="Could not load assets. Refresh to try again.";}
  finally{if(id===version){loading=false;loaded=true;draw();}}
 }
 function select(v,c=collection){version++;loading=false;loaded=false;error="";view=v;collection=c;listing=null;rows=[];inventory=[];next=0;draw();if(v!=="guide")void load();}
 async function write(command){if(!canWrite())return;writing=true;listing=null;draw();try{await trading.submitAsset(command);}finally{writing=false;if(active&&!state().pending){loaded=false;await load();}draw();}}
 function tabs(values,current,handler,cls){const nav=make("nav",cls);for(const [id,label] of values){const b=button(label,()=>handler(id),writing||!!state().busy);b.setAttribute("aria-pressed",String(id===current));nav.append(b);}return nav;}
 function draw(){
  root.hidden=!active;if(!active)return;root.replaceChildren();
  const views=tabs([["market","Player listings"],["owned","My collection"],["guide","Asset guide"]],view,v=>select(v),"asset-view-tabs");[...views.children].forEach((b,i)=>b.dataset.collectionView=["market","owned","guide"][i]);root.append(views);
  if(view==="guide"){for(const [heading,items] of [["Productive assets",ASSET_CATALOG.filter(i=>i.status==="grc721-candidate")],["Planned cosmetics",ASSET_CATALOG.filter(i=>i.status!=="grc721-candidate")]]){root.append(make("h3","asset-section-title",heading));const grid=make("div","asset-list");for(const item of items){const a=make("article","asset-entry asset-tile"),im=make("img","asset-art"),copy=make("div","asset-entry-copy");im.src=item.image;im.alt="";im.loading="lazy";copy.append(make("strong","",item.name),make("p","",item.description));a.append(im,copy);grid.append(a);}root.append(grid);}return;}
  if(view==="market"){const cat=tabs(Object.entries(kinds),collection,c=>select("market",c),"asset-category-tabs");[...cat.children].forEach((b,i)=>b.dataset.marketCollection=Object.keys(kinds)[i]);root.append(cat);}
  const bar=make("div","asset-toolbar"),s=state();bar.append(make("small","",s.scope?"Balance: "+(s.data?.inventory.coins??"—")+" Coin":"Connect Adena to trade"),button("Refresh",()=>void load(),loading||writing||!!s.busy));root.append(bar);
  if(error){root.append(make("p","asset-empty",error));return;}if(loading){root.append(make("p","asset-empty","Loading assets…"));return;}
  if(view==="owned"&&!s.scope){root.append(make("p","asset-empty","Connect your wallet to see your assets."));return;}
  if(listing&&view==="owned"){const form=make("form","asset-listing-form"),price=make("input"),duration=make("div","asset-duration");price.type="number";price.min="1";price.max="100000";price.required=true;price.value=String(listing.price??10);price.setAttribute("aria-label","Price in Coin");price.oninput=()=>{listing.price=price.value;};let ttl=listing.ttl??86400;for(const [seconds,label] of [[3600,"1h"],[21600,"6h"],[86400,"1d"],[259200,"3d"],[604800,"7d"]]){const b=button(label,()=>{ttl=seconds;listing.ttl=seconds;for(const x of duration.children)x.setAttribute("aria-pressed",String(x===b));});b.setAttribute("aria-pressed",String(ttl===seconds));duration.append(b);}const pub=make("button","","Publish listing");pub.type="submit";pub.disabled=!canWrite();form.append(make("strong","","List asset #"+listing.item.id),make("label","","Price in Coin"),price,make("small","","Offer duration"),duration,pub,button("Cancel",()=>{listing=null;draw();}));form.onsubmit=e=>{e.preventDefault();if(!listing||!canWrite()||!form.reportValidity())return;void write({action:"List"+listing.c,args:[listing.item.id,Number(price.value),ttl]});};root.append(form);return;}
  const grid=make("div","asset-list"),items=view==="market"?rows:inventory;
  if(!items.length)grid.append(make("p","asset-empty",view==="market"?"No active listings on this page.":"Your collection is empty."));
  for(const item of items){
   const c=view==="market"?item.collection:map[item.collection],{a,b}=card(c,item),mine=view==="owned"||item.owner===s.scope?.account,expired=item.price&&item.deadline<=Math.floor(Date.now()/1000);
   if(item.price)b.append(make("strong","asset-price",item.price+" Coin"),make("small","",expired?"Expired":mine?"Your listing":"Player "+item.owner.slice(-6)));
   if(item.listingUnknown)b.append(make("small","","Listing unavailable"));
   else if(view==="owned"&&!item.price)b.append(button("List for sale",()=>{listing={c,item};draw();},!canWrite()));
   else if(item.price){const op=expired?"Expire":mine?"Cancel":"BuyListed";b.append(button(expired?"Close expired offer":mine?"Cancel listing":"Buy for "+item.price+" Coin",()=>{if(!canWrite())return;if(!globalThis.confirm(expired?"Close expired listing?":mine?"Cancel this listing?":"Buy for "+item.price+" Coin?"))return;void write({action:op+c+(op==="BuyListed"?"":"Listing"),args:op==="BuyListed"?[item.id,item.nonce,item.price]:[item.id,item.nonce],...(op==="BuyListed"?{expectedOwner:item.owner}:{})});},!canWrite()||(op==="BuyListed"&&(s.data?.inventory.coins??0)<item.price)));}
   grid.append(a);
  }root.append(grid);if(view==="market"&&next)root.append(button("More listings",()=>void load(next),loading));
 }
 return {render(open){const s=state(),who=s.scope?.account??null,changed=who!==account||s.data!==lastData;account=who;lastData=s.data;const entering=open&&!active;active=!!open;if(!active){root.hidden=true;return;}if(changed&&view==="owned"){version++;loading=false;inventory=[];listing=null;loaded=false;}if(entering||changed&&view==="market")loaded=false;draw();if(!loaded&&!loading&&!writing&&view!=="guide"&&!s.busy&&!s.pending)void load();}};
}
