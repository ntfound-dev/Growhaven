import {openEntry,clearEntry,openWorldEntry} from "./chain/entry-session.mjs";
import {createWorldSceneSession} from "./chain/world-wallet.mjs";
const mode=new URLSearchParams(location.search).get("mode");
const el=id=>document.getElementById(id);
let busy=false;
async function enterGame(){
 el("entry-recovery").hidden=true;
 el("entry-message").textContent="Preparing your farm…";
 try{await import("./game.mjs");document.body.classList.remove("entry-loading");}
 catch(e){el("entry-message").textContent="The valley could not load. Check your internet connection and WebGL support. Reload to retry.";console.error(e);}
}
async function enterWorld(connect=false){
 if(busy)return;busy=true;el("entry-connect").disabled=true;
 el("entry-message").textContent=connect?"Approve Growhaven in Adena.":"Checking your Onyx wallet…";
 try{
  if(connect){
   const session=createWorldSceneSession();
   // Store a validated, explicitly connected session through the existing entry interface.
   await openWorldEntry({...session,resume:session.connect});
  }else await openWorldEntry();
 }catch(e){
  el("entry-message").textContent=e?.message||"Could not open the Onyx wallet session.";
  el("entry-recovery").hidden=false;return;
 }finally{busy=false;el("entry-connect").disabled=false;}
 await enterGame();
}
async function start(){
 if(mode==="world"){
  el("entry-connect").onclick=()=>void enterWorld(true);
  await enterWorld();return;
 }
 if(mode==="gno"){
  try{await openEntry(sessionStorage);}
  catch{clearEntry(sessionStorage);location.replace("./?entry=wallet");return;}
 }
 await enterGame();
}
void start();
