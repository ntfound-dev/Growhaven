import {verifiedAvatarGender} from "../player/player-avatar.mjs";
import {findEstateVisitV015,readEstateSceneV015,readOwnVisitPermissionV015} from "../chain/estate-visit-v015.mjs";
import {mountVisitScene,validVisitScene} from "./estate-visit-scene.mjs";
import {WORLD_V015_REALM} from "../chain/onboarding-v015.mjs";
const STELLAR_VISIT_REALM="stellar";
const visitRealm=scope=>scope?.realm===WORLD_V015_REALM||scope?.realm===STELLAR_VISIT_REALM?scope.realm:null;
// Public directory preview only. Never substitutes a host's inventory or
// wallet for the viewer's own scope, and never signs or changes profession.
export function mountEstateVisitDirectory(root,{worldState,find=findEstateVisitV015,readScene=readEstateSceneV015,readPermission=readOwnVisitPermissionV015,submitPermission}={}){
 const doc=root.ownerDocument,form=doc.createElement("form"),label=doc.createElement("label"),input=doc.createElement("input"),button=doc.createElement("button"),status=doc.createElement("p"),result=doc.createElement("div");
 label.textContent="Player username or wallet";input.required=true;input.maxLength=64;input.autocomplete="off";label.append(input);
 button.type="submit";button.textContent="Find estate";status.setAttribute("role","status");
 const heading=doc.createElement("summary");heading.textContent="Visit a player";form.append(label,button);root.replaceChildren(heading,form,status,result);
 const permission=doc.createElement("button"),permissionNote=doc.createElement("p");
 permission.type="button";permission.textContent="Check my visit permission";permissionNote.setAttribute("role","status");
 root.insertBefore(permission,form);root.insertBefore(permissionNote,form);
 let owner=null,epoch=0,busy=false,visible=false,activeVisit=null,permissionValue=null,permissionBusy=false;
 permission.onclick=async()=>{
  const current=scope();if(!current||permissionBusy||busy||!visible)return;
  const ticket=epoch;permissionBusy=true;sync(visible);
  try{
   if(permissionValue!==null&&typeof submitPermission==="function"){
    const allowed=!permissionValue;
    if(!confirm(allowed?"Allow other players to visit your estate?":"Close your estate to visitors?"))return;
    await submitPermission({action:"SetVisitPermission",args:[allowed]});
   }
   const value=await readPermission(current);
   if(ticket!==epoch||scope()?.account!==current.account)return;
   permissionValue=value;permissionNote.textContent=value?"Your estate is open to visitors.":"Your estate is closed to visitors.";
  }catch(e){if(ticket===epoch){permissionValue=null;permissionNote.textContent="Visit permission unavailable. Refresh and try again.";}}
  finally{if(ticket===epoch){permissionBusy=false;sync(visible);}}
 };
 const closeVisit=()=>{const visit=activeVisit;activeVisit=null;if(visit){visit.renderer?.destroy();clearInterval(visit.timer);if(visit.dialog.open)visit.dialog.close();visit.dialog.remove();}};
 async function openVisit(view,account,token){
  if(activeVisit||busy||token!==epoch||scope()?.account!==account||!visible)return;
  busy=true;sync(visible);status.textContent="Checking visit permission…";
  let opened=null;
  try{
   const scene=await readScene({account,owner:view.owner});
   if(token!==epoch||scope()?.account!==account||!visible)return;
   if(!validVisitScene(scene,account,view.owner)||scene.role!==view.role)throw Error("Invalid estate scene");
   const dialog=doc.createElement("dialog");dialog.className="estate-visit-scene";
   const stellar=view.realm===STELLAR_VISIT_REALM;
   if(stellar)dialog.setAttribute("data-realm",view.realm);
   const header=doc.createElement("header"),title=doc.createElement("strong"),exit=doc.createElement("button"),note=doc.createElement("p"),canvas=doc.createElement("div"),pad=doc.createElement("button");
   title.textContent=scene.username+" · "+scene.role;exit.type="button";exit.textContent="Return to village";
   const describe=height=>"Read-only property snapshot · block "+height+" · WASD / arrows or joystick. Production refreshes periodically."+(view.realm==="stellar"?"":" Shared presence is anonymous and optional.");
   function updateNote(height){
    if(stellar)note.title=describe(height);
    else note.textContent=describe(height);
   }
   updateNote(scene.height);
   canvas.className="visit-canvas";pad.className="visit-pad";pad.type="button";pad.textContent="✥";pad.setAttribute("aria-label","Move visitor with joystick");
   const social=doc.createElement("div"),join=doc.createElement("button"),guestStatus=doc.createElement("p");social.className="visit-presence";join.className="visit-presence-toggle";join.type="button";join.disabled=true;join.textContent="Join shared guests";join.setAttribute("aria-pressed","false");guestStatus.className="visit-presence-status";guestStatus.setAttribute("role","status");guestStatus.textContent="Solo · anonymous presence off";social.append(join,guestStatus);
   if(stellar){
    const identity=doc.createElement("div");
    identity.className="visit-identity";
    note.textContent="Visiting · View only";
    identity.append(title,note);header.append(identity,exit);
    canvas.tabIndex=-1;canvas.setAttribute("role","region");
    canvas.setAttribute("aria-label","Explore with WASD, arrow keys or joystick");
    dialog.append(header,social,canvas,pad);
   }else{
    header.append(title,exit);dialog.append(header,note,social,canvas,pad);
   }
   doc.body.append(dialog);
   const visit={dialog,renderer:null,timer:null};activeVisit=visit;opened=visit;
   const current=()=>activeVisit===visit&&token===epoch&&scope()?.account===account&&visible&&dialog.open;
   const invalidate=()=>{if(activeVisit===visit){closeVisit();status.textContent="Visit ended · permission or wallet changed."; }};
   exit.onclick=closeVisit;dialog.addEventListener("close",()=>{if(activeVisit===visit)closeVisit();});
   dialog.showModal();if(stellar)canvas.focus({preventScroll:true});else exit.focus();
   const gender=verifiedAvatarGender(account,worldState()?.character);if(!gender)throw Error("Your character is still loading. Sync your profile and try again.");
   const renderer=await mountVisitScene(dialog,scene,{isCurrent:current,onInvalid:invalidate,gender});
   if(!current()){renderer?.destroy();return;}visit.renderer=renderer;
   // A revoked permission or lost RPC closes the snapshot rather than showing stale access.
   let checking=false;visit.timer=setInterval(async()=>{if(checking||!current())return;checking=true;
    try{const next=await readScene({account,owner:view.owner});if(!current())return;const height=renderer.refresh(next);updateNote(height);status.textContent="Estate snapshot · block "+height;}
    catch{invalidate();}finally{checking=false;}
   },30000);
   status.textContent="Estate snapshot · block "+scene.height;
  }catch(e){if(opened&&activeVisit===opened)closeVisit();if(token===epoch)status.textContent=String(e.message||"3D estate unavailable");}
  finally{if(token===epoch){busy=false;sync(visible);}}
 }

 function reset(){closeVisit();epoch++;busy=false;permissionValue=null;permissionBusy=false;permissionNote.textContent="";input.value="";status.textContent="";result.replaceChildren();root.open=false;}
 function scope(){const s=worldState?.();return visitRealm(s?.scope)&&!s.busy&&!s.pending?s.scope:null;}
 function sync(show=true){
  const current=scope(),next=current?.account??null;
  if(next!==owner||!show&&visible){reset();owner=next;}
  visible=show&&!!next;root.hidden=!visible;button.disabled=!visible||busy;input.disabled=button.disabled;permission.disabled=!visible||busy||permissionBusy;permission.textContent=permissionValue===null?"Check my visit permission":permissionValue?"Close my estate":"Open my estate";
 }
 form.onsubmit=async e=>{
  e.preventDefault();const current=scope();if(!current||busy||permissionBusy||!visible)return;
  const token=++epoch;busy=true;button.disabled=true;input.disabled=true;result.replaceChildren();status.textContent="Checking visit permission…";
  try{
   const view=await find({account:current.account,search:input.value});
   if(token!==epoch||scope()?.account!==current.account||!visible)return;
   if(view.visitor!==current.account||view.realm!==visitRealm(current)||view.access!=="visitor"||view.canProduce!==false)throw Error("Invalid visitor view");
   const scene=await readScene({account:current.account,owner:view.owner});
   if(token!==epoch||scope()?.account!==current.account||!visible)return;
   if(scene.visitor!==current.account||scene.owner!==view.owner||scene.role!==view.role||scene.access!=="visitor"||scene.canProduce!==false)throw Error("Invalid estate scene");
   const title=doc.createElement("strong"),copy=doc.createElement("p");title.textContent=view.username+" · "+view.role;copy.textContent="Visits allowed. Your profession and belongings stay yours.";
   const list=doc.createElement("ul"),now=Math.floor(Date.now()/1000);
   const entries=scene.visual.plots??scene.visual.animals??scene.visual.jobs??[];
   for(const entry of entries){
    const li=doc.createElement("li"),name=entry.item||entry.kind||"Empty slot";
    li.textContent=name.replace(/([a-z])([A-Z])/g,"$1 $2")+(entry.ready>0?(entry.ready<=now?" · Ready":" · In production"):"");
    list.append(li);
   }
   if(!entries.length){const li=doc.createElement("li");li.textContent="No production assets yet.";list.append(li);}
   if(typeof scene.visual.cafeOpen==="boolean"){const li=doc.createElement("li");li.textContent=scene.visual.cafeOpen?"Café open":"Café closed";list.append(li);}
   const enter=doc.createElement("button");enter.type="button";enter.textContent="Visit estate in 3D";enter.onclick=()=>void openVisit(view,current.account,token);result.append(title,copy,list,enter);status.textContent="Estate snapshot · block "+scene.height;
  }catch(e){if(token===epoch)status.textContent=String(e.message||"Estate unavailable");}
  finally{if(token===epoch){busy=false;sync(visible);}}
 };
 sync(false);return {sync,isOpen:()=>!!activeVisit?.dialog.open};
}
