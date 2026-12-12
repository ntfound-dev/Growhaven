import {CHAT_MAX} from "./chat-protocol.mjs";
// Shared composer for the village and property visits. Opt-in; no chat history.
export function mountLocalChat(host,{client,onMute=()=>{},onIdentity=null}){
 const doc=host.ownerDocument,form=doc.createElement("form"),input=doc.createElement("input"),send=doc.createElement("button"),mute=doc.createElement("button"),status=doc.createElement("small");
 form.className="local-chat";form.hidden=true;input.type="text";input.maxLength=CHAT_MAX;input.placeholder="Say something…";input.setAttribute("aria-label","Local chat");input.autocomplete="off";
 send.type="submit";send.textContent="Say";mute.type="button";mute.textContent="Mute chat";mute.setAttribute("aria-pressed","false");status.setAttribute("role","status");
 form.append(input,send,mute,status);
 if(onIdentity){const label=doc.createElement("label"),check=doc.createElement("input");check.type="checkbox";label.append(check,doc.createTextNode(" Show verified player name and ID"));check.onchange=()=>onIdentity(check.checked);form.append(label);}
 const safety=doc.createElement("details"),summary=doc.createElement("summary"),select=doc.createElement("select"),reason=doc.createElement("select"),block=doc.createElement("button"),report=doc.createElement("button"),clear=doc.createElement("button");
 summary.textContent="Chat safety";select.setAttribute("aria-label","Recent chat sender");reason.setAttribute("aria-label","Report reason");
 for(const value of ["harassment","hate","spam","threat","other"]){const option=doc.createElement("option");option.value=value;option.textContent=value[0].toUpperCase()+value.slice(1);reason.append(option);}
 for(const [button,label] of [[block,"Block chat"],[report,"Report message"],[clear,"Clear blocks"]]){button.type="button";button.textContent=label;}
 safety.append(summary,select,block,reason,report,clear);form.append(safety);host.append(form);
 let reporting=false,selected="";
 function refreshSafety(){
  const current=client(),peers=current?.chatPeers?.()??[],previous=selected;
  select.replaceChildren();for(const v of peers){const option=doc.createElement("option");option.value=v.id;option.textContent=(v.chat[2]?v.chat[2][1]+" · GH-"+v.chat[2][0]:"Guest "+v.id.slice(0,6))+": "+v.chat[1];select.append(option);}
  if(peers.some(v=>v.id===previous))select.value=previous;selected=select.value;
  const chosen=peers.find(v=>v.id===selected);block.disabled=!chosen;report.disabled=reporting||!chosen?.reportEvidence;reason.disabled=report.disabled;clear.disabled=!(current?.blockedCount?.()>0);
 }
 select.onchange=()=>{selected=select.value;refreshSafety();};
 safety.addEventListener("toggle",()=>{if(safety.open)refreshSafety();});
 block.onclick=()=>{if(client()?.blockChat?.(selected)){status.textContent="Chat blocked on this device.";refreshSafety();}};
 clear.onclick=()=>{client()?.clearChatBlocks?.();status.textContent="Chat blocks cleared.";refreshSafety();};
 report.onclick=async()=>{if(reporting)return;reporting=true;refreshSafety();try{await client()?.reportChat(selected,reason.value);status.textContent="Message reported for review.";}catch{status.textContent="Report unavailable or expired.";}finally{reporting=false;refreshSafety();}};
 let muted=false;
 mute.onclick=()=>{muted=!muted;mute.textContent=muted?"Unmute chat":"Mute chat";mute.setAttribute("aria-pressed",String(muted));onMute(muted);};
 form.addEventListener("submit",e=>{e.preventDefault();if(client()?.say(input.value)){input.value="";status.textContent="Queued for local chat";}else status.textContent="Join the room or wait for the previous message.";});
 form.addEventListener("keydown",e=>{e.stopPropagation();});
 return {sync(){form.hidden=!client()?.active();if(safety.open)refreshSafety();},destroy(){form.remove();}};
}
