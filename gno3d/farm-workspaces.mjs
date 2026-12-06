// Client-only location routing. Never changes land, crop slot IDs or account assets.
export const professionWorkspaces = Object.freeze([
 Object.freeze({id:"starter",label:"Starter farm",role:"",x:2.35,z:.8,focus:"Farm & irrigation",detail:"Wheat, commercial crops, home and warehouse"}),
 Object.freeze({id:"rancher",label:"Rancher homestead",role:"Rancher",x:15,z:6.8,focus:"Rancher",detail:"Cow shed, chicken coop and animal production"}),
 Object.freeze({id:"chef",label:"Chef kitchen",role:"Chef",x:4,z:8.5,focus:"Chef",detail:"Cooking and food production"}),
 Object.freeze({id:"craftsman",label:"Craftsman workshop",role:"Craftsman",x:-13.5,z:2.4,focus:"Craftsman",detail:"Tools, components and furniture"})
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
 return orderedWorkspaces(profile).filter(w=>workspaceAccess(profile,w.id)!=="Basic");
}
export function defaultWorkspace(profile) {
 return ownedWorkspaces(profile).find(w=>workspaceAccess(profile,w.id)==="Primary")?.id??"starter";
}
export function retainWorkspace(profile,current="starter") {
 // Previously saved "farmer" preferences resolve to the unified farm.
 return ownedWorkspaces(profile).some(w=>w.id===current)?current:"starter";
}
export function workspaceLayerAllows(workspace,layer) {
 return layer==="shared"||workspace===layer||
  (workspace==="starter"&&["irrigation","crop-market"].includes(layer));
}
export function workspaceShopLayer(id) {
 return id==="tools"?"craftsman":id==="cafe"?"chef":id==="poultry"?"rancher":"crop-market";
}

// Continue the original east aisle through the rear fence to the commercial beds.
// Only Full mode uses this passage; local practice fences keep their original IDs.
const FARM_PASSAGE=Object.freeze({id:"farm-crop-aisle",x:2.35,z:-7.55,w:1.2,d:10.1});
export function farmPassageFence(fence) {
 return !fence.vertical&&fence.z===-11.8&&fence.x>0&&fence.x<5.2;
}
export function clearFarmPassage(x,z,r=0) {
 return Math.abs(x-FARM_PASSAGE.x)>FARM_PASSAGE.w/2+r||
  Math.abs(z-FARM_PASSAGE.z)>FARM_PASSAGE.d/2+r;
}
export function workspaceRoads(workspace,roads) {
 const shared=["main","farmhouse","warehouse","village-lane"];
 const local={starter:["farm-gate","seed","produce","pond"],rancher:["cattle","coop-lane","village-shops"],chef:["village-shops"],craftsman:["tools"]};
 const selected=roads.filter(r=>shared.includes(r.id)||(local[workspace]??[]).includes(r.id));
 return workspace==="starter"?[...selected,FARM_PASSAGE]:selected;
}
