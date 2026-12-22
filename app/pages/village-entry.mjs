import {applyMotionPreference} from "../ui/player-settings.mjs";
import {revealScene} from "../ui/scene-reveal.mjs";
// Keep startup feedback available even if a dependency fails to import.
const loading=document.getElementById("village-loading");
const message=document.getElementById("village-loading-message");
const reload=document.getElementById("village-reload");
const home=document.getElementById("village-loading-home");
applyMotionPreference();
let ready=false;
function fail(){
 if(ready||!loading.isConnected)return;
 loading.dataset.state="error";
 document.getElementById("village-loading-title").textContent="Unable to enter the valley";
 message.textContent="Your character or the valley could not finish loading. Try again or return to the main menu.";
 reload.hidden=false;home.hidden=false;
}
reload.addEventListener("click",()=>location.reload());
const timer=setTimeout(fail,25000);
addEventListener("growhaven:village-ready",()=>{
 ready=true;clearTimeout(timer);revealScene(loading);
},{once:true});
addEventListener("growhaven:village-error",()=>{clearTimeout(timer);fail();},{once:true});
const route=new URLSearchParams(location.search);
if(route.get("network")==="stellar"&&route.has("estate")){
 const {stellarVillageAdapter,stellarRetry}=await import("../chain/stellar-village.mjs");
 const {stellarHome}=await import("../chain/stellar-gameplay.mjs");
 const {atProfessionDestination}=await import("../chain/release-route.mjs");
 const adapter=stellarVillageAdapter();
 let destination;
 try{
  const scope=await adapter.wallet.resume();
  destination=stellarHome(await adapter.wallet.read(scope));
 }catch{destination=null;}
 if(!destination||!atProfessionDestination(location.href,destination))location.replace(destination??stellarRetry);
 else try{await import("./village.mjs?rev=guide-audit6");}catch(error){console.error(error);fail();}
}else try{await import("./village.mjs?rev=guide-audit6");}
catch(error){console.error(error);clearTimeout(timer);fail();}
