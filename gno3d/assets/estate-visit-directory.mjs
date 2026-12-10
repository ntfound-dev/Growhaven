import {findEstateVisitV015} from "../chain/estate-visit-v015.mjs";
import {WORLD_V015_REALM} from "../chain/onboarding-v015.mjs";
// Public directory preview only. Never substitutes a host's inventory or
// wallet for the viewer's own scope, and never signs or changes profession.
export function mountEstateVisitDirectory(root,{worldState,find=findEstateVisitV015}={}){
 const doc=root.ownerDocument,form=doc.createElement("form"),label=doc.createElement("label"),input=doc.createElement("input"),button=doc.createElement("button"),status=doc.createElement("p"),result=doc.createElement("div");
 label.textContent="Player username or wallet";input.required=true;input.maxLength=64;input.autocomplete="off";label.append(input);
 button.type="submit";button.textContent="Find estate";status.setAttribute("role","status");
 const heading=doc.createElement("summary");heading.textContent="Visit a player";form.append(label,button);root.replaceChildren(heading,form,status,result);
 let owner=null,epoch=0,busy=false,visible=false;
 function reset(){epoch++;busy=false;input.value="";status.textContent="";result.replaceChildren();root.open=false;}
 function scope(){const s=worldState?.();return s?.scope?.realm===WORLD_V015_REALM&&!s.busy&&!s.pending?s.scope:null;}
 function sync(show=true){
  const current=scope(),next=current?.account??null;
  if(next!==owner||!show&&visible){reset();owner=next;}
  visible=show&&!!next;root.hidden=!visible;button.disabled=!visible||busy;input.disabled=button.disabled;
 }
 form.onsubmit=async e=>{
  e.preventDefault();const current=scope();if(!current||busy||!visible)return;
  const token=++epoch;busy=true;button.disabled=true;input.disabled=true;result.replaceChildren();status.textContent="Checking visit permission…";
  try{
   const view=await find({account:current.account,search:input.value});
   if(token!==epoch||scope()?.account!==current.account||!visible)return;
   if(view.visitor!==current.account||view.realm!==WORLD_V015_REALM||view.access!=="visitor"||view.canProduce!==false)throw Error("Invalid visitor view");
   const title=doc.createElement("strong"),copy=doc.createElement("p");title.textContent=view.username+" · "+view.role;copy.textContent="Visits allowed. Your profession and belongings stay yours.";
   result.append(title,copy);status.textContent="Estate verified. Live estate scene not connected yet.";
  }catch(e){if(token===epoch)status.textContent=String(e.message||"Estate unavailable");}
  finally{if(token===epoch){busy=false;sync(visible);}}
 };
 sync(false);return {sync};
}
