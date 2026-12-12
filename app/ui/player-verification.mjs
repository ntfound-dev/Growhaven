import {verifyPlayerIdentity,endPlayerIdentity,playerIdentityStatus} from "../chain/player-auth-client.mjs";
import {menuText} from "./menu-language.mjs";
// The account identity check is separate from optional social providers.
export function mountPlayerVerification(root,{profile,account,enabled,world=()=>"v013",onSessionChange=()=>{},verify=verifyPlayerIdentity,logout=endPlayerIdentity,status=playerIdentityStatus}){
 const doc=root.ownerDocument,section=doc.createElement("section"),note=doc.createElement("p"),button=doc.createElement("button"),end=doc.createElement("button");
 section.className="player-verification";section.hidden=true;note.setAttribute("role","status");button.type=end.type="button";section.append(note,button,end);root.querySelector("#player-verification-slot").append(section);
 let busy=false,generation=0,current=null,state="idle";
 const scope=()=>enabled()&&account()&&profile()?.id?{wallet:account(),id:profile().id,world:world()}:null;
 const same=(a,b)=>!!a&&!!b&&a.wallet===b.wallet&&a.id===b.id&&a.world===b.world;
 function paint(){
  section.hidden=!current;section.dataset.state=state;
  note.textContent=menuText({idle:"identityPrompt",checking:"identityChecking",signing:"identitySigning",verified:"identityVerified",failed:"identityFailed",ended:"identityEnded"}[state]??"identityPrompt");
  button.textContent=menuText(state==="failed"?"identityRetry":"identityVerify");button.hidden=state==="verified";button.disabled=busy||!current;
  end.textContent=menuText("identityEnd");end.hidden=state!=="verified";end.disabled=busy||state!=="verified";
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
  sync();if(busy||!current)return;const target=current,stamp=++generation;busy=true;state=action==="verify"?"signing":"checking";paint();
  try{
   if(action==="verify"){
    const result=await verify(target.wallet,{world:target.world});
    if(!same(target,scope())||stamp!==generation||result?.playerId!==target.id)throw Error("Account changed");
    const p=await status(target.wallet,{world:target.world});
    if(!same(target,scope())||stamp!==generation||p?.playerId!==target.id)throw Error("Session not confirmed");
    state="verified";
   }else{await logout();if(stamp===generation&&same(target,scope()))state="ended";}
  }catch{if(stamp===generation&&same(target,scope()))state="failed";}
  finally{busy=false;sync();if(stamp===generation)onSessionChange(state);}
 }
 button.onclick=()=>void run("verify");end.onclick=()=>void run("logout");return {sync,refresh};
}
