// Both HUD sides use the same visibility preference and keyboard-accessible control.
export function installHudVisibility(doc,toggle,{key,targets,label,onChange,defaultOpen=false}){
 const win=doc.defaultView;
 toggle.type="button";
 toggle.setAttribute("aria-controls",targets.map(target=>target.id).join(" "));
 toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
 let expanded=defaultOpen,attention=false;
 try{const saved=win?.localStorage.getItem(key);if(saved==="open"||saved==="closed")expanded=saved==="open";}catch{}
 function setExpanded(value,remember=false){
  expanded=value;
  for(const target of targets)target.hidden=!value;
  toggle.setAttribute("aria-expanded",String(value));
  const description=(value?"Hide ":"Show ")+label+(attention?" — action required":"");
  toggle.setAttribute("aria-label",description);toggle.title=description;
  if(remember){try{win?.localStorage.setItem(key,value?"open":"closed");}catch{}}
  onChange?.(value);
 }
 setExpanded(expanded);
 toggle.addEventListener("click",()=>setExpanded(!expanded,true));
 return {setExpanded,setAttention(needed){attention=!!needed;toggle.setAttribute("data-attention",String(attention));const description=(expanded?"Hide ":"Show ")+label+(attention?" — action required":"");toggle.setAttribute("aria-label",description);toggle.title=description;}};
}

