import {CHAT_MAX} from "./chat-protocol.mjs";
// Shared composer for the village and property visits. Opt-in; no chat history.
export function mountLocalChat(host,{client,onMute=()=>{},onIdentity=null}){
 const doc=host.ownerDocument,form=doc.createElement("form"),input=doc.createElement("input"),send=doc.createElement("button"),mute=doc.createElement("button"),status=doc.createElement("small");
 form.className="local-chat";form.hidden=true;input.type="text";input.maxLength=CHAT_MAX;input.placeholder="Say something…";input.setAttribute("aria-label","Local chat");input.autocomplete="off";
 send.type="submit";send.textContent="Say";mute.type="button";mute.textContent="Mute chat";mute.setAttribute("aria-pressed","false");status.setAttribute("role","status");
 form.append(input,send,mute,status);
 if(onIdentity){const label=doc.createElement("label"),check=doc.createElement("input");check.type="checkbox";label.append(check,doc.createTextNode(" Show verified player name and ID"));check.onchange=()=>onIdentity(check.checked);form.append(label);}
 host.append(form);
 let muted=false;
 mute.onclick=()=>{muted=!muted;mute.textContent=muted?"Unmute chat":"Mute chat";mute.setAttribute("aria-pressed",String(muted));onMute(muted);};
 form.addEventListener("submit",e=>{e.preventDefault();if(client()?.say(input.value)){input.value="";status.textContent="Queued for local chat";}else status.textContent="Join the room or wait for the previous message.";});
 form.addEventListener("keydown",e=>{e.stopPropagation();});
 return {sync(){form.hidden=!client()?.active();},destroy(){form.remove();}};
}
