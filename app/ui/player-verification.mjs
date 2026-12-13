import {verifyPlayerIdentity,endPlayerIdentity,playerIdentityStatus} from "../chain/player-auth-client.mjs";
import {menuText} from "./menu-language.mjs";
// The account identity check is separate from optional social providers.
export function mountPlayerVerification(root,{profile,account,enabled,world=()=>"v013",onSessionChange=()=>{},verify=verifyPlayerIdentity,logout=endPlayerIdentity,status=playerIdentityStatus}){
 const doc=root.ownerDocument,section=doc.createElement("section"),note=doc.createElement("p"),button=doc.createElement("button"),end=doc.createElement("button");
 section.className="player-verification";section.hidden=true;note.setAttribute("role","status");button.type=end.type="button";const indicator=doc.createElement("span");indicator.className="verification-indicator";indicator.setAttribute("aria-hidden","true");section.append(indicator,note,button,end);root.querySelector("#player-verification-slot").append(section);
 let busy=false,generation=0,current=null,state="idle";
 const scope=()=>enabled()&&account()&&profile()?.id?{wallet:account(),id:profile().id,world:world()}:null;
 const same=(a,b)=>!!a&&!!b&&a.wallet===b.wallet&&a.id===b.id&&a.world===b.world;
 function paint(){
  section.hidden=!current;section.dataset.state=state;
  note.textContent=menuText({idle:"identityPrompt",checking:"identityChecking",preparing:"identityPreparing",signing:"identitySigning",confirming:"identityConfirming",timeout:"identityTimeout",declined:"identityDeclined",update:"identityUpdateWallet",unconfirmed:"identityUnconfirmed",verified:"identityVerified",failed:"identityFailed",ended:"identityEnded"}[state]??"identityPrompt");
  const waiting=busy||["checking","preparing","signing","confirming"].includes(state);
  button.textContent=menuText(["failed","timeout","declined","unconfirmed","update"].includes(state)?"identityRetry":"identityVerify");button.hidden=waiting||state==="verified";button.disabled=waiting||!current;
  end.textContent=menuText("identityEnd");end.hidden=state!=="verified";end.disabled=busy||state!=="verified";section.setAttribute("aria-busy",String(waiting));
 }
 function sync(){const next=scope();if(!same(current,next)&&(current||next)){generation++;current=next;state="idle";}paint();}
 async function refresh(){
  sync();if(!current||busy){if(!current)onSessionChange("idle");return;}
  const target=current,stamp=++generation;state="checking";paint();
  try{const p=await status(target.wallet,{world:target.world});if(stamp!==generation||!same(target,scope()))return;state=p?.playerId===target.id?"verified":"idle";}
  catch{if(stamp===generation&&same(target,scope()))state="failed";}
  finally{if(stamp===generation){paint();onSessionChange(state);}}
 }
 async function run(action){
  sync();if(busy||state==="checking"||!current)return;const target=current,stamp=++generation;busy=true;state=action==="verify"?"preparing":"checking";paint();
  try{
   if(action==="verify"){
    const result=await verify(target.wallet,{world:target.world,onPhase:phase=>{if(stamp===generation&&same(target,scope())){state=phase;paint();}}});
    if(!same(target,scope())||stamp!==generation||result?.playerId!==target.id)throw Error("Account changed");
    const p=await status(target.wallet,{world:target.world});
    if(!same(target,scope())||stamp!==generation||p?.playerId!==target.id)throw Error("Session not confirmed");
    state="verified";
   }else{await logout();if(stamp===generation&&same(target,scope()))state="ended";}
  }catch(error){if(stamp===generation&&same(target,scope())){
   if(error?.code==="SIGN_TIMEOUT")state="timeout";
   else if(error?.code==="WALLET_UPDATE_REQUIRED")state="update";
   else if(error?.code==="SIGN_NOT_APPROVED")state="declined";
   else if(error?.code==="CONFIRM_FAILED"||state==="confirming"){
    // The response may have been lost after the session was created. Check it once;
    // do not submit the proof again or prompt Adena a second time.
    state="checking";paint();
    try{const p=await status(target.wallet,{world:target.world});if(stamp===generation&&same(target,scope()))state=p?.playerId===target.id?"verified":"unconfirmed";}
    catch{if(stamp===generation&&same(target,scope()))state="unconfirmed";}
   }else state="failed";
  }}
  finally{busy=false;sync();if(stamp===generation)onSessionChange(state);}
 }
 button.onclick=()=>void run("verify");end.onclick=()=>void run("logout");return {sync,refresh};
}
