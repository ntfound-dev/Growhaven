import {socialProviders,validateSocialStatus,verifiedSocialUrl,socialAccountRequest} from "../chain/social-accounts-client.mjs";
export function mountSocialAccounts(root,{account,enabled,request=socialAccountRequest,navigate=url=>location.assign(url),origin=()=>location.origin}){
 const rows=new Map(socialProviders.map(provider=>{
  const row=root.querySelector('[data-social-provider="'+provider+'"]');return [provider,{button:row.querySelector("button"),label:row.querySelector("small")}];
 })),note=root.querySelector("#social-status");
 let generation=0,current=null,busy=false,states=new Map(),confirmProvider=null;
 function paint(){
  for(const [provider,row] of rows){
   const state=states.get(provider),linked=state?.linked===true;
   row.label.textContent=linked?"Linked":state?.available?"Not linked":"Not available";
   row.button.textContent=confirmProvider===provider?"Confirm unlink":linked?"Unlink":"Link";
   row.button.disabled=busy||!enabled()||!current||!(linked||state?.available);
  }
 }
 function reset(){generation++;current=null;busy=false;states=new Map();confirmProvider=null;note.textContent="";paint();}
 function sync(){if(current&&current!==account())reset();}
 async function refresh(){
  reset();const wallet=account();
  if(!enabled()||!wallet)return;
  current=wallet;const stamp=generation;busy=true;paint();
  try{const value=await request(wallet,"status");if(stamp!==generation||wallet!==account())return;states=validateSocialStatus(value);}
  catch{if(stamp===generation)note.textContent="Verify your player identity to link accounts when available.";}
  finally{if(stamp===generation){busy=false;paint();}}
 }
 async function act(provider){
  if(busy||!enabled()||!current||current!==account())return;
  const state=states.get(provider);if(!state||!state.linked&&!state.available)return;
  if(state.linked&&confirmProvider!==provider){confirmProvider=provider;note.textContent="Unlink this account from Growhaven? Select Confirm unlink to continue.";paint();return;}
  const wallet=current,stamp=generation;confirmProvider=null;busy=true;note.textContent="";paint();
  try{
   if(state.linked){const result=await request(wallet,"unlink",provider);if(stamp!==generation||wallet!==account())return;if(result?.provider!==provider||result.linked!==false)throw Error("Invalid unlink response");await refresh();if(current===wallet)note.textContent="Account unlinked.";}
   else{const result=await request(wallet,"link",provider);if(stamp!==generation||wallet!==account())return;navigate(verifiedSocialUrl(provider,result?.url,origin()));}
  }catch{if(stamp===generation){states=new Map();note.textContent="Account action unavailable. Close and reopen this panel to refresh.";}}
  finally{if(stamp===generation){busy=false;paint();}}
 }
 for(const [provider,row] of rows)row.button.onclick=()=>void act(provider);
 root.addEventListener("close",reset);
 paint();return {refresh,reset,sync};
}
