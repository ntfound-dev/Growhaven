import {landFieldAccess,farmlandPlotCount,farmlandPlantable} from "./land-market.mjs?v=land27";
import {starterLandTitle} from "./farmer-care.mjs";

export function renderFarmlandPanel({$,setText,s,landInfoIndex,landInfoRefreshing,landOverview,v012Mode,v013Mode}){
 const info=landFieldAccess(s?.profile,landInfoIndex),title=v012Mode?starterLandTitle(s?.profile):null;
 const find=$("land-info-find"),refresh=$("land-info-refresh");
 find.hidden=true;refresh.disabled=landInfoRefreshing||!!s?.busy||!!s?.pending;
 $("land-info-route").hidden=true;
 // This is an ownership overview, not a second farm or an invented expansion.
 const summary=$("land-info-price").closest?.(".land-info-summary"),doc=summary?.ownerDocument;
 if(doc){
  let overview=doc.getElementById("land-ownership-overview");
  if(!overview){overview=doc.createElement("section");overview.id="land-ownership-overview";overview.setAttribute("aria-label","Owned farmland");summary.after(overview);}
  overview.hidden=!landOverview||!info;
  if(!overview.hidden){
   const label=doc.createElement("h3");label.textContent="Your plots";
   const grid=doc.createElement("div");grid.className="land-ownership-grid";
   for(let i=0;i<s.profile.business.land.length;i++){
    if(!farmlandPlantable(s.profile,i))continue;
    const tile=doc.createElement("div"),art=doc.createElement("img"),name=doc.createElement("strong"),badge=doc.createElement("small");
    art.src="./assets/nft/land.svg";art.alt="";name.textContent="Field "+(i+1);badge.textContent="Owned";
    tile.append(art,name,badge);grid.append(tile);
   }
   overview.replaceChildren(label,grid);
  }
 }
 if(!info){setText("land-info-title","Checking farmland");setText("land-info-price","Ownership unavailable");setText("land-info-capacity","Refresh your farm to check your land.");setText("land-info-balance","");setText("land-info-description","No purchase is required to sync an existing property.");return;}
 setText("land-info-title",title&&info.index===0?"Starter Farmland · Field 1":"Field "+info.field+(info.isOwned?": Owned":": Locked"));
 const recovery=!v013Mode&&!!title&&info.index>0&&info.index<6;
 setText("land-info-price",recovery?"Legacy crop recovery":info.isOwned?"Already unlocked":info.cost+" Coin");
 setText("land-info-capacity",title?farmlandPlotCount(s.profile)+" NFT-backed gameplay plots":v012Mode?info.owned+" productive plots":info.owned+" / "+info.max+" fields owned");
 setText("land-info-balance",info.paidCount?info.paidCount+" paid expansion"+(info.paidCount===1?"":"s")+" included":v012Mode?(s.profile?.starter?.role==="Farmer"&&s.profile?.starter?.state==="CLAIMED"?"1 starter farmland NFT (1 gameplay plot)":(v013Mode?"Tutorial farm (1 plot)":"Tutorial farm (6 plots)")):"6 starter fields included");
 setText("land-info-description",recovery?"Harvest your existing crop. This slot cannot be replanted in the game.":info.isOwned?"Your property is already active. Walk to the field to plant.":info.paidCount?"Your purchased fields are already unlocked (Field 7"+(info.owned>7?"–"+info.owned:"")+"). This is a different field.":"Buy one expansion at the Livestock Exchange to unlock the next field.");
 $("land-info-route").hidden=info.isOwned||recovery;
 setText("land-info-next",info.missing>0?"Next expansion: "+info.missing+" more Coin needed.":"Next expansion: "+info.cost+" Coin at Livestock Exchange.");
 if(landOverview){setText("land-info-title","My Farmland");setText("land-info-price",title?farmlandPlotCount(s.profile)+" owned plots":info.owned+" plots");setText("land-info-description",info.owned>=info.max?"Maximum land capacity reached.":"Follow the road to Village Gate. Visit the Livestock Exchange and choose Farmland to expand.");$("land-info-route").hidden=info.owned>=info.max;}
 const index=info.isOwned?info.index:info.latestExpansion;
 if(index!==null){find.hidden=false;find.dataset.index=String(index);setText("land-info-find","Find my Field "+(index+1));}
}
