import {openEntry,clearEntry,openWorldEntry} from "./chain/entry-session.mjs";
import {WORLD_FULL_REALM} from "./chain/gno-rpc.mjs";
import {createWorldWallet,createWorldSceneSession} from "./chain/world-wallet.mjs?v=session12";
const mode=new URLSearchParams(location.search).get("mode");
const full=mode==="world-full";
const gameplayFactory=full?async()=>{const sdk=await import("./assets/gameplay-sdk.mjs?v=session12");return sdk.createGameplaySession({sdk,adena:globalThis.adena});}:null;
const scene=()=>full?createWorldSceneSession(createWorldWallet({realm:WORLD_FULL_REALM,gameplayFactory})):createWorldSceneSession();
const el=id=>document.getElementById(id);
let busy=false;
async function enterGame(){
 el("entry-recovery").hidden=true;
 el("entry-message").textContent="Preparing your farm…";
 try{await import("./game.mjs?v=journal14");document.body.classList.remove("entry-loading");}
 catch(e){el("entry-message").textContent="The valley could not load. Check your internet connection and WebGL support. Reload to retry.";console.error(e);}
}
async function enterWorld(connect=false){
 if(busy)return;busy=true;el("entry-connect").disabled=true;
 el("entry-message").textContent=connect?"Approve Growhaven in Adena.":"Checking your Onyx wallet…";
 try{
  const session=scene();
  // Revalidate the account and scope on this page, then read the authoritative profile.
  await openWorldEntry(connect?{...session,resume:session.connect}:session);
  const state=session.state();
  if(full&&state.snapshot?.claimed&&state.scope?.account){
   try{sessionStorage.setItem("growhaven-last-full-farm",state.scope.account);}catch{/* Optional label hint. */}
  }
 }catch(e){
  el("entry-message").textContent=e?.message||"Could not open the Onyx wallet session.";
  el("entry-recovery").hidden=false;return;
 }finally{busy=false;el("entry-connect").disabled=false;}
 await enterGame();
}
async function start(){
 if(mode==="world"||full){
  if(full)el("entry-recovery").querySelector("a").href="./world-play.html?realm=full";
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
