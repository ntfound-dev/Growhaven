import {RANCH_SPAWN,ranchRoads} from "./ranch-layout.mjs?v=ranch10fix1";
// Client-only location routing. Never changes land, crop slot IDs or account assets.
export const professionWorkspaces = Object.freeze([
 Object.freeze({id:"starter",label:"Starter farm",role:"",x:2.35,z:.8,focus:"Farm & irrigation",detail:"Wheat, commercial crops, home and warehouse"}),
 Object.freeze({id:"rancher",label:"Rancher homestead",role:"Rancher",...RANCH_SPAWN,focus:"Rancher",detail:"Cattle pens, chicken coop, apiary, home and warehouse"}),
 Object.freeze({id:"chef",label:"Town kitchen",role:"Chef",location:"village",x:4,z:8.5,focus:"Chef",detail:"Cooking and food production"}),
 Object.freeze({id:"craftsman",label:"Town workshop",role:"Craftsman",location:"village",x:-13.5,z:2.4,focus:"Craftsman",detail:"Tools, components and furniture"})
]);

export function workspaceAccess(profile,id) {
 const workspace=professionWorkspaces.find(w=>w.id===id);
 if(!workspace||!profile?.snapshot?.claimed)return null;
 const role=id==="starter"?"Farmer":workspace.role;
 const business=profile.business;
 if(business?.primary===role)return "Primary";
 if(business?.secondary===role)return "Secondary";
 return id==="starter"?"Starter":business?"Basic":null;
}
const priority=["Primary","Secondary","Starter","Basic"];
export function orderedWorkspaces(profile) {
 return professionWorkspaces.filter(w=>workspaceAccess(profile,w.id))
  .sort((a,b)=>priority.indexOf(workspaceAccess(profile,a.id))-priority.indexOf(workspaceAccess(profile,b.id)));
}
export function ownedWorkspaces(profile) {
 return orderedWorkspaces(profile).filter(w=>w.location!=="village"&&workspaceAccess(profile,w.id)!=="Basic");
}
export function defaultWorkspace(profile) {
 return ownedWorkspaces(profile).find(w=>workspaceAccess(profile,w.id)==="Primary")?.id??"starter";
}
export function retainWorkspace(profile,current="starter") {
 // Previously saved "farmer" preferences resolve to the unified farm.
 return ownedWorkspaces(profile).some(w=>w.id===current)?current:"starter";
}
// Explicit gate requests take precedence over account-scoped saved preferences.
export function resolveWorkspaceEntry(profile,{requestedRanch=false,requestedStarter=false,v012=false,scopeChanged=false,saved=null,current="starter"}={}){
 const permitted=ownedWorkspaces(profile).some(w=>w.id==="rancher");
 const next=requestedRanch?"rancher":requestedStarter?"starter":retainWorkspace(profile,scopeChanged?(saved||(v012&&permitted?"rancher":"starter")):current);
 return {next,preview:requestedRanch&&!permitted};
}
export function workspaceLayerAllows(workspace,layer) {
 return layer==="shared"||workspace===layer||
  (workspace==="starter"&&layer==="irrigation");
}
export function workspaceShopLayer(id) {
 return id==="tools"?"craftsman":id==="cafe"?"chef":id==="poultry"?"rancher":"crop-market";
}

// Inner farm aisle ends inside the original fenced plot grid.
const FARM_PASSAGE=Object.freeze({id:"farm-inner-aisle",x:2.35,z:-6.8,w:1.0,d:8.4});
export function workspaceRoads(workspace,roads) {
 if(workspace==="rancher")return ranchRoads(roads);
 const shared=["main","farmhouse","warehouse","village-lane"];
 const local={starter:["farm-gate","pond","reserve-lane-0","reserve-lane-1","gate-field-lane-west","gate-field-lane-east","east-meadow-lane","east-meadow-connector"],rancher:["cattle","coop-lane","village-shops"],chef:["village-shops"],craftsman:["tools"]};
 const selected=roads.filter(r=>shared.includes(r.id)||(local[workspace]??[]).includes(r.id));
 return workspace==="starter"?[...selected,FARM_PASSAGE]:selected;
}
