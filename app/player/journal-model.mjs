import {singleStarterPlot,farmlandVisible} from "../professions/farmer/land-market.mjs";

// Pure eligibility hints; the existing World contract remains authoritative.
export function productionActions(profile,slot,now){
 if(!profile?.inventory.claimed||!Number.isInteger(slot)||slot<0||slot>2)return [];
 const inv=profile.inventory,p=profile.production?.[slot];if(!p)return [];
 const out=[],crop=slot<(inv.role==="Farmer"?3:1),animal=slot<(inv.role==="Rancher"?3:1);
 if(crop&&!p.ready&&inv.cornSeeds>0)out.push("PlantCorn");
 if(crop&&p.ready>now&&!p.fertilized&&inv.fertilizer>0)out.push("FertilizeCorn");
 if(crop&&p.ready>0&&p.ready<=now)out.push("HarvestCorn");
 if(animal&&!p.animalReady&&inv.corn>0)out.push("Feed");
 if(animal&&p.animalReady>0&&p.animalReady<=now)out.push("Collect");
 return out;
}
export const professionDetails=Object.freeze({
 Farmer:{detail:"Grow crops and supply the village.",icon:'<path d="M12 21V3m0 6-4-4m4 8 5-5m-5 8-5-5m5 8 5-5"/>'},
 Rancher:{detail:"Raise livestock, sell milk and eggs.",icon:'<path d="M6 8 3 5v5l3 2m12-4 3-3v5l-3 2M7 7h10l2 6-2 6H7l-2-6z"/><rect x="8" y="13" width="8" height="5" rx="2"/><path d="M9 10h.01M15 10h.01"/>'},
 Chef:{detail:"Turn farm produce into nourishing meals.",icon:'<path d="M6 15v5h12v-5M6 15a4 4 0 1 1 2-7 4 4 0 1 1 8 0 4 4 0 1 1 2 7M6 17h12"/>'},
 Craftsman:{detail:"Craft tools and useful goods.",icon:'<path d="m14 4 6 6-3 3-2-2-9 9-2-2 9-9-2-2zM4 20l-1 1"/>'}
});
export const professionIcon=role=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(professionDetails[role]?.icon??'<path d="M4 20V9l8-6 8 6v11z"/>')+'</svg>';
export function journalFieldRows(view,business,profile=null){
 const beds=(view?.beds??[]).map((bed,i)=>({label:"Plot "+(i+1),kind:bed.kind,crop:bed.kind==="wheat"?"wheat":bed.kind==="commercial"?bed.job.item:null,job:bed.job})).filter((_,i)=>!singleStarterPlot(profile)||farmlandVisible(profile,i,view.beds[i]));
 return {beds,overflow:(view?.overflow??[]).map(i=>({label:"Unplaced crop",kind:"commercial",crop:business.cropJobs[i].item,job:business.cropJobs[i]}))};
}
