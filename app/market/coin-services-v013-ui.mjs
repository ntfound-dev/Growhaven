import {isModernSceneRealm} from "../chain/scene-realm.mjs";
import {createRpc,validAddress} from "../chain/gno-rpc.mjs";
import {parseCafeState,parseCafeMenu,parseCafeQueue,parseWorkshopRepairQuote,repairQuoteCommand} from "../chain/estate-services-v013.mjs";
import {readNftPortfolio} from "../chain/nft-portfolio.mjs";
import {marketArt} from "./market-art.mjs";
import {resolveServicePlayer} from "../chain/player-directory-v013.mjs";
const human=s=>s.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
export async function readCoinCafe(scope,provider,rpc=createRpc()){
 if(!isModernSceneRealm(scope?.realm)||!validAddress(scope.account)||!validAddress(provider)||provider===scope.account)throw Error("Choose another player's valid address.");
 const query=method=>rpc.queryRealm(scope.realm,method,provider);
 const [state,menu,queue]=await Promise.all([query("CafeState").then(parseCafeState),query("CafeMenu").then(parseCafeMenu),query("CafeQueue").then(parseCafeQueue)]);
 return {state,menu,queue};
}
export async function readCoinRepair(scope,provider,id,rpc=createRpc(),portfolioReader=readNftPortfolio){
 if(!isModernSceneRealm(scope?.realm)||!validAddress(scope.account)||!validAddress(provider)||provider===scope.account||!Number.isSafeInteger(id)||id<1||id>1000000000)throw Error("Choose a valid maker and owned tool NFT.");
 const portfolio=await portfolioReader(scope.account,{realm:scope.realm,rpc});
 if(!portfolio.claimed||!portfolio.assets.some(a=>a.collection==="GH_TOOL"&&a.id===id&&!a.listed&&!a.price))throw Error("This tool NFT is not available in your bag.");
 return parseWorkshopRepairQuote(await rpc.queryRealm(scope.realm,"WorkshopRepairQuote",[provider,id]),provider,id);
}
export function mountCoinServices({doc,container,scope,inv,business,locked,submit,canSubmit,rpc=createRpc()}){
 const section=doc.createElement("section");section.className="market-board";container.append(section);
 const el=(tag,cls,text,parent=section)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;parent.append(e);return e;};
 const button=(parent,label,fn,disabled=false)=>{const b=el("button","board-action",label,parent);b.type="button";b.disabled=locked||disabled;b.onclick=fn;return b;};
 const heading=el("div","board-heading");el("h3","","Player services",heading);el("p","board-note","Trade directly with a Chef or Craftsman using Coin. Confirm every purchase in Adena.");
 const nav=el("div","board-filters"),panel=el("div","board-card");let generation=0;
 const input=(parent,label,placeholder,type="text")=>{const l=el("label","board-note",label,parent),i=el("input","",undefined,l);i.type=type;i.placeholder=placeholder;i.disabled=locked;if(type==="number"){i.min="1";i.max="1000000000";i.step="1";}return i;};
 const live=()=>section.isConnected&&!locked&&canSubmit();
 function show(mode){generation++;panel.replaceChildren();for(const b of nav.children)b.setAttribute("aria-pressed",String(b.dataset.service===mode));
  el("strong","",mode==="cafe"?"Visit a player cafe":"Repair your equipment NFT",panel);
  const provider=input(panel,mode==="cafe"?"Chef username or wallet":"Craftsman username or wallet","Player name or g1…");provider.autocomplete="off";provider.maxLength=40;
  const id=mode==="repair"?input(panel,"Your tool NFT ID","1","number"):null;
  const results=el("div","",undefined,panel);el("p","board-note","Search by exact username (case-insensitive) to load a live quote.",results);
  function invalidate(){generation++;results.replaceChildren();el("p","board-note","Load a fresh quote.",results);load.disabled=locked;}
  provider.oninput=invalidate;if(id)id.oninput=invalidate;
  const load=button(panel,mode==="cafe"?"Load menu":"Get repair quote",async()=>{
   if(!live())return;const token=++generation,search=provider.value.trim(),tool=Number(id?.value);results.replaceChildren();el("p","board-note","Reading blockchain…",results);load.disabled=true;
   const current=()=>token===generation&&live()&&provider.value.trim()===search&&(!id||Number(id.value)===tool);
   const pay=(command)=>{if(!current())return;generation++;for(const b of results.querySelectorAll("button"))b.disabled=true;submit(command);};
   try{
    const player=await resolveServicePlayer(scope,search,mode==="cafe"?"Chef":"Craftsman",rpc);if(!current())return;const owner=player.owner;
    const identity=()=>{const label=el("strong","",player.username+" · Player #"+player.id,results);label.title=owner;el("p","board-note",player.role+" · "+owner.slice(0,8)+"…"+owner.slice(-6),results);};
    if(mode==="cafe"){const cafe=await readCoinCafe(scope,owner,rpc);if(!current())return;results.replaceChildren();identity();el("p","board-note",cafe.state.open?"Open · "+cafe.queue.occupied+"/"+cafe.queue.capacity+" seats":"Cafe closed",results);
     if(!cafe.menu.length)el("p","board-note","No priced dishes.",results);
     if(cafe.menu.length)el("p","board-note","Keep enough Coin for your next production supplies. If you are short, sell your goods first.",results);
     for(const row of cafe.menu){const card=el("article","board-card",undefined,results),summary=el("div","board-request",undefined,card),img=el("img","board-art",undefined,summary);img.src=marketArt(row.item);img.alt="";img.width=68;img.height=62;el("strong","",human(row.item)+" · "+row.price+" Coin",summary);el("p","board-note",row.stock+" available",card);
      const affordable=Number.isSafeInteger(inv.coins)&&inv.coins>=0&&Number.isSafeInteger(row.price)&&row.price>0&&inv.coins>=row.price;
      el("p","board-note",affordable?"Coin left after purchase: "+(inv.coins-row.price):"Not enough Coin for this meal.",card);
      const unavailable=!cafe.state.open||row.stock<1||!affordable;
      button(card,"Buy to bag",()=>pay({action:"BuyCafeMeal",args:[owner,row.item,row.price]}),unavailable||!business||business.used>=business.capacity);
      button(card,"Dine in",()=>pay({action:"DineAtCafe",args:[owner,row.item,row.price]}),unavailable||cafe.queue.occupied>=cafe.queue.capacity);
     }
    }else{const quote=await readCoinRepair(scope,owner,tool,rpc);if(!current())return;results.replaceChildren();identity();if(!quote){el("p","board-note","Repair unavailable. Check maker parts, tool condition and service price.",results);return;}
     el("strong","","Tool #"+quote.id+" · "+quote.price+" Coin",results);el("p","board-note",quote.uses+"/"+quote.maxUses+" → "+Math.min(quote.maxUses,quote.uses+10)+"/"+quote.maxUses+" charges",results);button(results,"Confirm repair",()=>pay(repairQuoteCommand(quote)),inv.coins<quote.price);
    }
   }catch(e){if(current()){results.replaceChildren();el("p","board-note",e.message||"Service unavailable. Refresh the quote.",results);}}finally{if(current())load.disabled=locked;}
  });
 }
 for(const [mode,label] of [["cafe","Cafe"],["repair","Repair"]]){const b=button(nav,label,()=>show(mode));b.dataset.service=mode;}show("cafe");
}
