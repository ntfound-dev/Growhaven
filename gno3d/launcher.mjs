import {createAdena} from "./chain/adena.mjs";
import {WORLD_FULL_REALM} from "./chain/gno-rpc.mjs";
import {createWorldWallet,createWorldSceneSession} from "./chain/world-wallet.mjs";
import {createGnoAdapter} from "./chain/gno.mjs";
import {createFarmSession} from "./chain/farm-session.mjs";
import {rememberEntry,clearEntry} from "./chain/entry-session.mjs";
import {readAvatar,saveAvatar} from "./assets/player-avatar.mjs";
const el=id=>document.getElementById(id);
for(const choice of document.querySelectorAll("input[name=avatar]")){
 choice.checked=choice.value===readAvatar(localStorage);
 choice.addEventListener("change",()=>{if(choice.checked)saveAvatar(localStorage,choice.value)});
}
let busy=false;
function status(message,type=""){el("wallet-status").textContent=message;el("wallet-status").dataset.state=type;}
function detect(){
 const found=typeof globalThis.adena?.AddEstablish==="function";
 el("wallet-indicator").textContent=found?"Adena detected":"Wallet required";
 el("wallet-indicator").dataset.state=found?"ready":"";
 return found;
}
// Only check a returning player's prior routing hint. Enter always verifies the wallet again.
async function updatePlayLabel(){
 const button=el("world-full-start");
 try{
  const account=sessionStorage.getItem("growhaven-last-full-farm");
  if(!account||!globalThis.adena)return;
  if(await createAdena().account()===account&&!busy)button.textContent="Continue farming";
 }catch{/* A locked or unavailable wallet keeps the normal Play entry. */}
}
void updatePlayLabel();
const query=new URLSearchParams(location.search);
if(query.get("entry")==="wallet")status("Your wallet session needs to be verified again.","error");
detect();window.addEventListener("focus",detect);setTimeout(detect,1000);
el("local-start").addEventListener("click",()=>clearEntry(sessionStorage));
async function enter(mode){
 if(busy)return;
 if(!detect()){status("Install or enable Adena in a compatible browser, then try again.","error");return}
 const buttons=["world-full-start","wallet-start","valley-start"].map(el),active=el(mode==="world-full"?"world-full-start":mode==="world"?"wallet-start":"valley-start"),label=active.textContent;
 busy=true;for(const button of buttons)button.disabled=true;active.textContent="Waiting for Adena…";
 status("Approve Growhaven in your wallet. No transaction is requested.");
 try{
   if(mode==="world"||mode==="world-full"){
    const session=mode==="world-full"?createWorldSceneSession(createWorldWallet({realm:WORLD_FULL_REALM})):createWorldSceneSession();await session.connect();
    if(mode==="world-full"&&session.state().snapshot?.claimed){
     try{sessionStorage.setItem("growhaven-last-full-farm",session.state().scope.account);}catch{/* Optional routing hint. */}
    }
    status("Wallet verified. Entering "+(mode==="world-full"?"World Full":"legacy World")+"…","ready");location.assign("./play.html?mode="+mode);
   }else{
    const session=createFarmSession(createGnoAdapter());await session.connect();rememberEntry(sessionStorage,session.state().scope);
    status("Wallet verified. Entering legacy Valley…","ready");location.assign("./play.html?mode=gno");
   }
 }catch(e){clearEntry(sessionStorage);status(e.message,"error");}
 finally{busy=false;for(const button of buttons)button.disabled=false;active.textContent=label;}
}

el("wallet-start").onclick=()=>enter("world");
el("world-full-start").onclick=()=>enter("world-full");
el("valley-start").onclick=()=>enter("gno");
