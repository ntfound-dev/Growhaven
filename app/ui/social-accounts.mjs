import {menuText} from "./menu-language.mjs";
import {socialProviders,validateSocialStatus,verifiedSocialUrl,socialAccountRequest} from "../chain/social-accounts-client.mjs";
export function mountSocialAccounts(root,{account,enabled,request=socialAccountRequest,navigate=url=>location.assign(url),origin=()=>location.origin}){
 const rows=new Map(socialProviders.map(provider=>{
  const row=root.querySelector('[data-social-provider="'+provider+'"]');return [provider,{button:row.querySelector("button"),label:row.querySelector("small")}];
 })),note=root.querySelector("#social-status");
 let generation=0,current=null,busy=false,states=new Map(),confirmProvider=null,identity="idle",availability="unknown";
 function paint(){
  for(const [provider,row] of rows){
   const state=states.get(provider),linked=state?.linked===true;
   const actionable=identity==="verified"&&!!current&&enabled()&&(linked||state?.available===true);
   row.label.textContent=linked?menuText("socialLinked"):"";
   row.label.hidden=!linked;
   row.button.textContent=menuText(confirmProvider===provider?"socialConfirmUnlink":linked?"socialUnlink":"socialLink");
   row.button.hidden=!actionable;
   row.button.disabled=busy||!actionable;
   row.button.closest("[data-social-provider]").dataset.available=String(actionable);
  }
 }
 function reset(){generation++;current=null;busy=false;states=new Map();confirmProvider=null;identity="idle";availability="unknown";note.textContent="";paint();}
 function sync(){if(current&&current!==account())reset();}
 async function refresh(verification=identity){
  reset();identity=verification;const wallet=account();
  if(!enabled()||!wallet||identity!=="verified"){paint();return;}
  current=wallet;const stamp=generation;busy=true;note.textContent=menuText("socialChecking");paint();
  try{const value=await request(wallet,"status");if(stamp!==generation||wallet!==account())return;states=validateSocialStatus(value);availability="ready";note.textContent=![...states.values()].some(x=>x.available||x.linked)?menuText("socialComingSoon"):[...states.values()].some(x=>!x.available&&!x.linked)?menuText("socialSomeUnavailable"):"";}
  catch(error){if(stamp===generation){availability=error?.status===503?"disabled":"error";note.textContent=menuText(availability==="disabled"?"socialComingSoon":"socialUnavailableNote");}}
  finally{if(stamp===generation){busy=false;paint();}}
 }
 async function act(provider){
  if(busy||identity!=="verified"||!enabled()||!current||current!==account())return;
  const state=states.get(provider);if(!state||!state.linked&&!state.available)return;
  if(state.linked&&confirmProvider!==provider){confirmProvider=provider;note.textContent=menuText("socialConfirmNote");paint();return;}
  const wallet=current,stamp=generation;confirmProvider=null;busy=true;note.textContent="";paint();
  try{
   if(state.linked){const result=await request(wallet,"unlink",provider);if(stamp!==generation||wallet!==account())return;if(result?.provider!==provider||result.linked!==false)throw Error("Invalid unlink response");await refresh();if(current===wallet)note.textContent=menuText("socialUnlinked");}
   else{const result=await request(wallet,"link",provider);if(stamp!==generation||wallet!==account())return;navigate(verifiedSocialUrl(provider,result?.url,origin()));}
  }catch{if(stamp===generation){states=new Map();note.textContent=menuText("socialUnavailableNote");}}
  finally{if(stamp===generation){busy=false;paint();}}
 }
 for(const [provider,row] of rows)row.button.onclick=()=>void act(provider);
 root.addEventListener("close",reset);
 paint();return {refresh,reset,sync};
}
