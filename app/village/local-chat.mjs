import {chatMessageKey,selectedChatMessage} from "./chat-selection.mjs";
import {CHAT_MAX} from "./chat-protocol.mjs";
// Shared composer for the village and property visits. Shown while presence is active; no chat history.
export function mountLocalChat(host,{client,onMute=()=>{},onIdentity=null}){
 const doc=host.ownerDocument,form=doc.createElement("form"),input=doc.createElement("input"),send=doc.createElement("button"),mute=doc.createElement("button"),status=doc.createElement("small");
 form.className="local-chat";form.hidden=true;input.type="text";input.maxLength=CHAT_MAX;input.placeholder="Say something…";input.setAttribute("aria-label","Local chat");input.autocomplete="off";
 send.type="submit";send.textContent="Say";mute.type="button";mute.textContent="Mute chat";mute.setAttribute("aria-pressed","false");status.setAttribute("role","status");
 form.append(input,send,mute,status);
 if(onIdentity){const label=doc.createElement("label"),check=doc.createElement("input");check.type="checkbox";label.append(check,doc.createTextNode(" Show verified player name and ID"));check.onchange=()=>onIdentity(check.checked);form.append(label);}
 const safety=doc.createElement("details"),summary=doc.createElement("summary"),select=doc.createElement("select"),reason=doc.createElement("select"),block=doc.createElement("button"),report=doc.createElement("button"),clear=doc.createElement("button");
 summary.textContent="Chat safety";select.setAttribute("aria-label","Recent chat message");reason.setAttribute("aria-label","Report reason");
 for(const value of ["harassment","hate","spam","threat","other"]){const option=doc.createElement("option");option.value=value;option.textContent=value[0].toUpperCase()+value.slice(1);reason.append(option);}
 for(const [button,label] of [[block,"Block chat"],[report,"Report message"],[clear,"Clear blocks"]]){button.type="button";button.textContent=label;}
 safety.append(summary,select,block,reason,report,clear);form.append(safety);host.append(form);
 let reporting=false,selected="",rendered="";
 function refreshSafety(){
  const current=client(),peers=(current?.chatPeers?.()??[]).filter(v=>chatMessageKey(v)!==null);
  const chosen=selectedChatMessage(peers,selected);
  if(!chosen)selected="";
  const signature=JSON.stringify(peers.map(chatMessageKey));
  if(signature!==rendered||!select.options.length){
   const placeholder=doc.createElement("option");placeholder.value="";placeholder.textContent="Choose a message";
   select.replaceChildren(placeholder);
   for(const v of peers){const option=doc.createElement("option");option.value=chatMessageKey(v);option.textContent=(v.chat[2]?v.chat[2][1]+" · GH-"+v.chat[2][0]:"Guest "+v.id.slice(0,6))+": "+v.chat[1];select.append(option);}
   rendered=signature;
  }
  select.value=selected;select.disabled=reporting||!peers.length;
  block.disabled=reporting||!chosen;report.disabled=reporting||!chosen?.reportEvidence;reason.disabled=report.disabled;clear.disabled=reporting||!(current?.blockedCount?.()>0);
 }
 select.onchange=()=>{selected=select.value;refreshSafety();};
 safety.addEventListener("toggle",()=>{if(safety.open)refreshSafety();});
 block.onclick=()=>{const current=client(),chosen=selectedChatMessage(current?.chatPeers?.()??[],selected);if(chosen&&current.blockChat(chosen.id,selected)){status.textContent="Chat blocked on this device.";refreshSafety();}};
 clear.onclick=()=>{const current=client();if(!current)return;current.clearChatBlocks();status.textContent="Chat blocks cleared.";refreshSafety();};
 report.onclick=async()=>{
  if(reporting)return;const current=client(),key=selected,chosen=selectedChatMessage(current?.chatPeers?.()??[],key),why=reason.value;
  if(!current||!chosen?.reportEvidence){status.textContent="Choose an available message.";refreshSafety();return;}
  reporting=true;refreshSafety();
  try{const result=await current.reportChat(key,why);if(!["reported","duplicate"].includes(result))throw Error("Report unavailable");status.textContent=result==="duplicate"?"Message already reported.":"Message reported for review.";}
  catch{status.textContent="Report unavailable or expired. Try again.";}
  finally{reporting=false;refreshSafety();}
 };
 let muted=false;
 mute.onclick=()=>{muted=!muted;mute.textContent=muted?"Unmute chat":"Mute chat";mute.setAttribute("aria-pressed",String(muted));onMute(muted);};
 form.addEventListener("submit",async e=>{
  e.preventDefault();
  const room=client();
  if(room?.needsVerification?.()){
   send.disabled=true;
   try{await room.verify();status.textContent="Verified. Send your message when ready.";}
   catch{status.textContent="Connect your wallet and verify chat to speak.";}
   finally{send.disabled=false;sync();}
   return;
  }
  if(room?.say(input.value)){input.value="";status.textContent="Queued for local chat";}else status.textContent=room?.needsVerification?.()?"Verify chat to speak.":"Wait for the previous message, or rejoin the shared village.";});
 form.addEventListener("keydown",e=>{e.stopPropagation();});
 function sync(){
  if(client()?.needsVerification)send.textContent=client().needsVerification()?"Verify chat":"Say";
  form.hidden=!client()?.active();if(form.hidden){selected="";safety.open=false;}if(safety.open)refreshSafety();}
 return {sync,destroy(){form.remove();}};
}
