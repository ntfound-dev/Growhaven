// Shared controls for Village and both profession estates. Presentation only.
export const cameraSettings=(yaw,zoom,indoors=false)=>({yaw:indoors?0:yaw,zoom:Math.max(.75,Math.min(indoors?1.15:1.35,zoom))});
export function mountVillageHUD({doc=document,full,v012,estate,trading,openDirectory,openMap,showFeed,guideToExit}){
 const el=id=>doc.getElementById(id),root=el("village-game-hud"),menu=el("village-game-menu"),camera=el("village-camera-dialog"),session=el("village-session-dialog");
 let yaw=0,zoom=1;
 root.hidden=!full;
 const dialogs=[menu,camera,session],open=d=>{for(const other of dialogs)if(other!==d&&other.open)other.close();if(!d.open)d.showModal();};
 for(const [id,d] of [["village-menu-toggle",menu],["village-camera-toggle",camera],["village-session-toggle",session]])el(id).onclick=()=>{refresh();open(d);};
 for(const d of dialogs){d.querySelector("[data-close]").onclick=()=>d.close();d.addEventListener("close",()=>root.querySelector('[aria-controls="'+d.id+'"]')?.focus());}
 const go=(id,fn)=>{el(id).onclick=()=>{menu.close();fn();};};
 go("village-menu-directory",openDirectory);go("village-menu-map",openMap);go("village-menu-exit",guideToExit);go("village-menu-feed",showFeed);
 el("village-menu-feed").hidden=!!estate;
 el("village-menu-connect").onclick=()=>el("village-connect").click();
 el("village-menu-sync").onclick=()=>{if(trading.state().scope)void trading.sync();else el("village-connect").click();};
 el("village-menu-wallet-review").onclick=()=>{menu.close();el("village-wallet-hud").click();};
 const updateCamera=()=>{el("village-camera-angle").textContent=Math.round(yaw*180/Math.PI)+"°";el("village-camera-zoom").value=String(zoom);el("village-camera-zoom-value").textContent=Math.round(zoom*100)+"%";};
 el("village-camera-left").onclick=()=>{yaw-=Math.PI/4;updateCamera();};
 el("village-camera-right").onclick=()=>{yaw+=Math.PI/4;updateCamera();};
 el("village-camera-zoom").oninput=e=>{zoom=Number(e.currentTarget.value);updateCamera();};
 el("village-camera-reset").onclick=()=>{yaw=0;zoom=1;updateCamera();};updateCamera();
 el("village-menu-exit").textContent=estate?"Village Gate":"Farm Gate";
 el("village-menu-help").href=v012?"./onboarding-v012.html":"./world-play.html?realm=full";
 function refresh(){
  const s=trading.state(),g=s.gameplay??{},inv=s.data?.inventory??s.displayData?.inventory;
  const text=s.scope?(s.busy?"Working…":s.pending?"Review pending transaction":inv?.claimed?"Wallet connected":"Claim or sync your farm"):"Connect Adena";
  el("village-menu-wallet-status").textContent=text;
  el("village-menu-account").textContent=s.scope?s.scope.account:"";
  el("village-menu-connect").hidden=!!s.scope;el("village-menu-connect").disabled=!!s.busy||!!s.pending;
  el("village-menu-sync").disabled=!s.scope||!!s.busy||!!s.pending;
  el("village-menu-wallet-review").hidden=!s.pending;
  el("village-menu-coins").textContent=inv?.claimed?String(inv.coins):"—";
  const trigger=el("village-session-toggle");trigger.dataset.active=String(!!g.active);trigger.setAttribute("aria-label",g.active?"Auto-sign active":"Auto-sign");
  el("village-session-connect").hidden=!!s.scope;
  el("village-session-connect").disabled=!!s.busy||!!s.pending;
  el("village-session-message").textContent=el("village-wallet-status").textContent;
 }
 el("village-session-connect").onclick=()=>el("village-connect").click();
 return {refresh,dialogsOpen:()=>dialogs.some(d=>d.open),camera:indoors=>cameraSettings(yaw,zoom,indoors),graphicsHost:full?el("village-graphics-host"):doc.body};
}
