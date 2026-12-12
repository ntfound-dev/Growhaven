// An acknowledgment, not consent to tracking. No wallet or game keys are touched.
export const noticeKey="growhaven-storage-notice-v2";
export function noticeAcknowledged(storage){
 try{return storage?.getItem(noticeKey)==="1";}catch{return false;}
}
export function acknowledgeNotice(storage){
 try{storage?.setItem(noticeKey,"1");}catch{/* Storage may be blocked. */}
}
export function resetNotice(storage){
 try{storage?.removeItem(noticeKey);}catch{/* Storage may be blocked. */}
}
export function mountPrivacyNotice(doc=document){
 const el=id=>doc.getElementById(id),notice=el("storage-notice"),dialog=el("privacy-dialog");
 let storage;
 try{storage=doc.defaultView?.localStorage;}catch{/* Storage may be blocked. */}
 notice.hidden=noticeAcknowledged(storage);
 // The same versioned acknowledgment survives navigation and deployments.
 doc.defaultView?.addEventListener?.("storage",event=>{if(event.key===noticeKey||event.key===null)notice.hidden=noticeAcknowledged(storage);});
 const open=()=>{if(!dialog.open)dialog.showModal();};
 el("privacy-open").addEventListener("click",open);
 el("storage-details").addEventListener("click",open);
 el("storage-dismiss").addEventListener("click",()=>{acknowledgeNotice(storage);notice.hidden=true;});
 el("privacy-reset-notice").addEventListener("click",()=>{resetNotice(storage);notice.hidden=false;dialog.close();});
}
if(typeof document!=="undefined")mountPrivacyNotice();
