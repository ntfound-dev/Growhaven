import {revealScene} from "../ui/scene-reveal.mjs";
import {walletNetworkFeedback,entryReadFeedback} from "../ui/wallet-feedback.mjs?v=entry-recovery3";
import {candidateSceneReady,createCandidateSceneAdapter} from "../chain/scene-entry-v015.mjs";
import {WORLD_V015_REALM} from "../chain/onboarding-v015.mjs";
import {releaseHome,professionEntryV013,professionEntryV015,atProfessionDestination} from "../chain/release-route.mjs?v=entry-route2";
import {openEntry,clearEntry,openWorldEntry} from "../chain/entry-session.mjs";
import {WORLD_FULL_REALM,WORLD_V012_REALM,WORLD_V013_REALM,subscribeRpcConnection} from "../chain/gno-rpc.mjs";
import {createWorldWallet,createWorldSceneSession} from "../chain/world-wallet.mjs?v=entry-route2";
const mode=new URLSearchParams(location.search).get("mode");
const v015=mode==="world-v015",v013=mode==="world-v013",v012=mode==="world-v012"||v013||v015;
const full=mode==="world-full"||v012;
const realm=v015?WORLD_V015_REALM:v013?WORLD_V013_REALM:v012?WORLD_V012_REALM:WORLD_FULL_REALM;
const gameplayFactory=full?async()=>{const sdk=await import("../assets/gameplay-sdk.mjs?v=session12");return sdk.createGameplaySession({sdk,adena:globalThis.adena,realm});}:null;
const scene=onEntryStage=>v015?createWorldSceneSession(createCandidateSceneAdapter()):full?createWorldSceneSession(createWorldWallet({realm,gameplayFactory,onEntryStage})):createWorldSceneSession();
const el=id=>document.getElementById(id);
let busy=false,retryReadOnly=false,recoverEntry=false,automaticRetries=0;
// Resume once after a successful read-only network recovery; never reopen an approval.
const unsubscribe=subscribeRpcConnection(state=>{if(state==="connected"&&recoverEntry&&automaticRetries<1&&!busy){recoverEntry=false;automaticRetries++;queueMicrotask(()=>void enterWorld(false));}});
const entryStages={network:["Connecting to Onyx","Checking the testnet connection…"],profile:["Loading your farm","Reading your character and farm from Onyx…"]};
function showEntry(state,title,message,{button=null,reload=false,walletNote=false}={}){
 // All controls are derived from the current state, never from the previous request.
 el("entry-screen").dataset.state=state;
 el("entry-title").textContent=title;
 el("entry-message").textContent=message;
 el("entry-recovery").hidden=state!=="wallet"||!button;
 el("entry-wallet-note").hidden=!walletNote;
 el("entry-connect").textContent=button??"Connect wallet";
 el("entry-connect").disabled=state!=="wallet";
 el("entry-reload").hidden=!reload||!!button;
}
function showWalletError(error,stage){
 const raw=String(error?.message||"Could not open the Onyx wallet session.");
 console.warn("Growhaven entry:",raw);
 retryReadOnly=false;recoverEntry=false;
 const read=entryReadFeedback(error,stage);
 if(read){retryReadOnly=read.readOnly;recoverEntry=(stage==="network"||read.code==="ONYX-PROFILE-READ")&&automaticRetries<1;console.warn("Growhaven entry recovery:",read.code);showEntry("wallet",read.title,read.text,{button:read.button});return;}
 const network=walletNetworkFeedback(error);
 if(network){showEntry("wallet",network.title,network.text,{button:network.button});return;}
 const locked=/WALLET_LOCKED|unlock Adena|Adena is locked/i.test(raw);
 const rejected=/CONNECTION_REJECTED|declined|rejected/i.test(raw);
 const missing=/NOT_CONNECTED|not connected|not installed|not found|not available|no account/i.test(raw);
 showEntry("wallet",locked?"Unlock your wallet":rejected?"Connection declined":missing?"Connect your wallet":"Could not connect",
 locked?"Open Adena, unlock your wallet, then try again.":rejected?"You can reconnect whenever you are ready.":missing?"Open Adena to enter Growhaven.":"Check your internet and open Adena, then try again.",{button:missing?"Connect wallet":"Try again",walletNote:missing});
}
el("entry-reload").onclick=()=>location.reload();
async function enterGame(){
 recoverEntry=false;unsubscribe();
 showEntry("loading","Loading the valley","Preparing your character and the valley…");
 let timer,readyHandler;
 try{
  const rendered=new Promise((resolve,reject)=>{readyHandler=resolve;addEventListener("growhaven:farm-ready",readyHandler,{once:true});timer=setTimeout(()=>reject(Error("Farm rendering timed out")),25000);});
  await Promise.all([import("./game.mjs?v=guide-audit5"),rendered]);revealScene(el("entry-screen"));
 }
 catch(e){showEntry("error","Unable to enter the valley","Check your internet connection and try again.",{reload:true});console.error(e);}
 finally{clearTimeout(timer);removeEventListener("growhaven:farm-ready",readyHandler);}
}
async function enterWorld(connect=false){
 if(busy)return;busy=true;recoverEntry=false;
 showEntry(connect?"approval":"loading",connect?"Approve in Adena":"Checking your wallet",connect?"Approve the connection or network change in Adena.":"Getting your farm ready…");
 let stage="wallet",slow=false;
 const showStage=()=>{if(!busy)return;if(stage==="wallet"){if(slow)showEntry(connect?"approval":"loading",connect?"Waiting for Adena":"Checking your wallet","Open Adena to check your account.",{reload:true});}else{const [title,message]=entryStages[stage];showEntry("loading",title,slow?"This is taking longer than usual.":message,{reload:slow});}};
 const watchdog=setTimeout(()=>{slow=true;showStage();},12000);
 try{
  const session=scene(next=>{stage=next;showStage();});
  // Revalidate the account and scope on this page, then read the authoritative profile.
  await openWorldEntry(connect?{...session,resume:session.connect}:session);
  const state=session.state();
  if(v015&&!state.pending){
   const destination=professionEntryV015(state.profile?.profession);
   if(!destination){location.replace(releaseHome("v015"));return;}
   if(!atProfessionDestination(location.href,destination)){location.replace(destination);return;}
  }
  if(v013&&!state.pending&&state.profile?.inventory?.role&&state.profile?.starter?.state==="CLAIMED"){
   const destination=professionEntryV013(state.profile);
   if(!destination){location.replace(releaseHome("v013"));return;}
   const target=destination+(new URLSearchParams(location.search).get("session")==="1"?"&session=1":"");
   if(!atProfessionDestination(location.href,target)){location.replace(target);return;}
  }
  if(v012&&!state.pending&&(!state.profile?.character||!state.snapshot?.claimed||(state.profile?.inventory?.role&&state.profile?.starter?.state!=="CLAIMED"))){if(v013)location.replace(releaseHome("v013"));else location.replace("./#account-setup");return;}
  if(full&&!v012&&state.snapshot?.claimed&&state.scope?.account){
   try{sessionStorage.setItem("growhaven-last-full-farm",state.scope.account);}catch{/* Optional label hint. */}
  }
 }catch(e){
  showWalletError(e,stage);return;
 }finally{clearTimeout(watchdog);busy=false;}
 await enterGame();
}
async function start(){
 if(new URLSearchParams(location.search).get("network")==="stellar"){
  const {stellarVillageAdapter,stellarRetry}=await import("../chain/stellar-village.mjs");
  const {stellarHome}=await import("../chain/stellar-gameplay.mjs");
  try{
   const session=await openWorldEntry(createWorldSceneSession(stellarVillageAdapter().wallet));
   const destination=stellarHome(session.state().profile);
   if(!destination||!atProfessionDestination(location.href,destination)){location.replace(destination??stellarRetry);return;}
   document.body.dataset.network="stellar";
   await enterGame();
  }catch{location.replace(stellarRetry);}
  return;
 }
 if(v015&&!candidateSceneReady()){
  showEntry("error","This world is not open yet","Please return to the main menu or try again later.",{reload:true});return;
 }
 if(mode==="world"||full){
  el("entry-connect").onclick=()=>void enterWorld(!retryReadOnly);
  await enterWorld();return;
 }
 if(mode==="gno"){
  try{await openEntry(sessionStorage);}
  catch{clearEntry(sessionStorage);location.replace("./?entry=wallet");return;}
 }
 if(mode==="gno"){await enterGame();return;}
 location.replace("./#account-setup");
}
void start();
