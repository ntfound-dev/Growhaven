import {verifyPlayerIdentity,endPlayerIdentity} from "../chain/player-auth-client.mjs";
// Optional, explicit wallet proof. No login attempts on render or page load.
export function mountPlayerVerification(root,{profile,account,enabled,world=()=>"v013",onSessionChange=()=>{},verify=verifyPlayerIdentity,logout=endPlayerIdentity}){
 const doc=root.ownerDocument,section=doc.createElement("section"),note=doc.createElement("p"),button=doc.createElement("button"),end=doc.createElement("button");
 section.className="player-verification";section.hidden=true;note.setAttribute("role","status");button.type=end.type="button";button.textContent="Verify player identity";end.textContent="End verified session";section.append(note,button,end);root.prepend(section);
 let busy=false;
 function sync(){section.hidden=!enabled()||!profile()||!account();if(!busy)note.textContent=profile()?"Player ID: GH-"+profile().id+" · Verification is optional.":"Verify your character.";button.disabled=end.disabled=busy;}
 async function run(action){
  if(busy)return;const wallet=account(),id=profile()?.id;if(!enabled()||!wallet||!id)return;busy=true;button.disabled=end.disabled=true;
  try{
   if(action==="verify"){const result=await verify(wallet,{world:world()});if(account()!==wallet||profile()?.id!==id||result?.playerId!==id){await logout();throw Error("Account changed");}note.textContent="Verified · GH-"+result.playerId+" · "+result.username;}
   else{await logout();note.textContent="Verified session ended.";}
  }catch{note.textContent="Verification unavailable. Check Adena or continue playing anonymously.";}
  finally{busy=false;button.disabled=end.disabled=false;void onSessionChange();}
 }
 button.onclick=()=>void run("verify");end.onclick=()=>void run("logout");return {sync};
}
