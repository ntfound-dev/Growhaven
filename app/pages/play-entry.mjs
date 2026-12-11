import {revealScene} from "../ui/scene-reveal.mjs";
import {candidateSceneReady,createCandidateSceneAdapter} from "../chain/scene-entry-v015.mjs";
import {WORLD_V015_REALM} from "../chain/onboarding-v015.mjs";
import {releaseHome,professionEntryV015} from "../chain/release-route.mjs";
import {openEntry,clearEntry,openWorldEntry} from "../chain/entry-session.mjs";
import {WORLD_FULL_REALM,WORLD_V012_REALM,WORLD_V013_REALM} from "../chain/gno-rpc.mjs";
import {createWorldWallet,createWorldSceneSession} from "../chain/world-wallet.mjs?v=session12";
const mode=new URLSearchParams(location.search).get("mode");
const v015=mode==="world-v015",v013=mode==="world-v013",v012=mode==="world-v012"||v013||v015;
const full=mode==="world-full"||v012;
const realm=v015?WORLD_V015_REALM:v013?WORLD_V013_REALM:v012?WORLD_V012_REALM:WORLD_FULL_REALM;
const gameplayFactory=full?async()=>{const sdk=await import("../assets/gameplay-sdk.mjs?v=session12");return sdk.createGameplaySession({sdk,adena:globalThis.adena,realm});}:null;
const scene=()=>v015?createWorldSceneSession(createCandidateSceneAdapter()):full?createWorldSceneSession(createWorldWallet({realm,gameplayFactory})):createWorldSceneSession();
const el=id=>document.getElementById(id);
let busy=false;
function showEntry(state,title,message){
 el("entry-screen").dataset.state=state;
 el("entry-title").textContent=title;
 el("entry-message").textContent=message;
}
function showWalletError(error){
 const raw=String(error?.message||"Could not open the Onyx wallet session.");
 const locked=/WALLET_LOCKED|unlock Adena|Adena is locked/i.test(raw);
 const rejected=/CONNECTION_REJECTED|declined|rejected/i.test(raw);
 const missing=/NOT_CONNECTED|not connected|not installed|not found|not available|no account/i.test(raw);
 showEntry("wallet",locked?"Unlock your wallet":rejected?"Connection declined":missing?"Connect your wallet":"Wallet connection needs attention",
 locked?"Open Adena, unlock your wallet, then try again.":rejected?"You can reconnect whenever you are ready.":missing?"Open Adena and connect to Growhaven on Onyx.":"Check Adena and your network, then try again.");
 el("entry-connect").textContent=locked?"Try again":rejected?"Reconnect Adena":"Connect Adena & enter";
 el("entry-error-text").textContent=raw;
 el("entry-error-details").open=false;
 el("entry-error-details").hidden=false;
 el("entry-recovery").hidden=false;
}
el("entry-reload").onclick=()=>location.reload();
async function enterGame(){
 el("entry-recovery").hidden=true;
 showEntry("loading","Loading the valley","Preparing your farm and the village…");
 let timer,readyHandler;
 try{
  const rendered=new Promise((resolve,reject)=>{readyHandler=resolve;addEventListener("growhaven:farm-ready",readyHandler,{once:true});timer=setTimeout(()=>reject(Error("Farm rendering timed out")),25000);});
  await Promise.all([import("./game.mjs?v=ranch18"),rendered]);revealScene(el("entry-screen"));
 }
 catch(e){showEntry("error","Unable to enter the valley","Check your internet connection and WebGL support, then reload.");el("entry-reload").hidden=false;console.error(e);}
 finally{clearTimeout(timer);removeEventListener("growhaven:farm-ready",readyHandler);}
}
async function enterWorld(connect=false){
 if(busy)return;busy=true;el("entry-connect").disabled=true;
 el("entry-error-details").hidden=true;
 el("entry-recovery").hidden=!connect;
 if(connect)el("entry-connect").textContent="Waiting for Adena…";
 showEntry(connect?"approval":"loading",connect?"Approve in Adena":"Checking your wallet",connect?"Confirm the connection in your wallet to continue.":"Reading your farm on the Onyx testnet…");
 try{
  const session=scene();
  // Revalidate the account and scope on this page, then read the authoritative profile.
  await openWorldEntry(connect?{...session,resume:session.connect}:session);
  const state=session.state();
  if(v015&&!state.pending){
   const destination=professionEntryV015(state.profile?.profession);
   if(!destination){location.replace(releaseHome("v015"));return;}
   if(new URL(destination,location.href).href!==location.href){location.replace(destination);return;}
  }
  if(v012&&!state.pending&&(!state.profile?.character||!state.snapshot?.claimed||(state.profile?.inventory?.role&&state.profile?.starter?.state!=="CLAIMED"))){if(v013)location.replace(releaseHome("v013"));else location.replace("./#account-setup");return;}
  if(full&&!v012&&state.snapshot?.claimed&&state.scope?.account){
   try{sessionStorage.setItem("growhaven-last-full-farm",state.scope.account);}catch{/* Optional label hint. */}
  }
 }catch(e){
  showWalletError(e);return;
 }finally{busy=false;el("entry-connect").disabled=false;}
 await enterGame();
}
async function start(){
 if(v015&&!candidateSceneReady()){
  showEntry("error","V0.1.5 is awaiting activation","The candidate world is not verified for gameplay. No wallet request was made.");
  el("entry-reload").hidden=false;return;
 }
 if(mode==="world"||full){
  if(full)el("entry-recovery").querySelector("a").href=v012?(v015?releaseHome("v015"):v013?releaseHome("v013"):"./#account-setup"):"./world-play.html?realm=full";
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
