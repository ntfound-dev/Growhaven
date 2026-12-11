import {landFieldAccess,farmlandPlotCount} from "./land-market.mjs?v=land27";
import {starterLandTitle} from "./farmer-care.mjs";

export function renderFarmlandPanel({$,setText,s,landInfoIndex,landInfoRefreshing,landOverview,v012Mode,v013Mode}){
 const info=landFieldAccess(s?.profile,landInfoIndex),title=v012Mode?starterLandTitle(s?.profile):null;
 const find=$("land-info-find"),refresh=$("land-info-refresh");
 find.hidden=true;refresh.disabled=landInfoRefreshing||!!s?.busy||!!s?.pending;
 $("land-info-route").hidden=true;
 if(!info){setText("land-info-title","Checking farmland");setText("land-info-price","Ownership unavailable");setText("land-info-capacity","Refresh your farm to check your land.");setText("land-info-balance","");setText("land-info-description","No purchase is required to sync an existing property.");return;}
 setText("land-info-title",title&&info.index===0?"Starter Farmland · Field 1":"Field "+info.field+(info.isOwned?": Owned":": Locked"));
 const recovery=!v013Mode&&!!title&&info.index>0&&info.index<6;
 setText("land-info-price",recovery?"Legacy crop recovery":info.isOwned?"Already unlocked":info.cost+" Coin");
 setText("land-info-capacity",title?farmlandPlotCount(s.profile)+" NFT-backed gameplay plots":v012Mode?info.owned+" productive plots":info.owned+" / "+info.max+" fields owned");
 setText("land-info-balance",info.paidCount?info.paidCount+" paid expansion"+(info.paidCount===1?"":"s")+" included":v012Mode?(s.profile?.starter?.role==="Farmer"&&s.profile?.starter?.state==="CLAIMED"?"1 starter farmland NFT (1 gameplay plot)":(v013Mode?"Tutorial farm (1 plot)":"Tutorial farm (6 plots)")):"6 starter fields included");
 setText("land-info-description",recovery?"Harvest your existing crop. This slot cannot be replanted in the game.":info.isOwned?"Your property is already active. Walk to the field to plant.":info.paidCount?"Your purchased fields are already unlocked (Field 7"+(info.owned>7?"–"+info.owned:"")+"). This is a different field.":"Buy one expansion at the Livestock Exchange to unlock the next field.");
 $("land-info-route").hidden=info.isOwned||recovery;
 setText("land-info-next",info.missing>0?"Next expansion: "+info.missing+" more Coin needed.":"Next expansion: "+info.cost+" Coin at Livestock Exchange.");
 if(landOverview){setText("land-info-title","My Farmland");setText("land-info-price",title?farmlandPlotCount(s.profile)+" owned plots":info.owned+" plots");setText("land-info-description",info.owned>=info.max?"Maximum land capacity reached.":"Walk to Village Gate, then visit Livestock Exchange → Farmland to buy an expansion.");$("land-info-route").hidden=info.owned>=info.max;}
 const index=info.isOwned?info.index:info.latestExpansion;
 if(index!==null){find.hidden=false;find.dataset.index=String(index);setText("land-info-find","Find my Field "+(index+1));}
}
