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
try{await import("./village.mjs?rev=craftsman-workflow-1");}
catch(error){console.error(error);clearTimeout(timer);fail();}
