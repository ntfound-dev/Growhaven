import {verifyPlayerIdentity,endPlayerIdentity,playerIdentityStatus} from "../chain/player-auth-client.mjs";
// Verification is explicit. The displayed state is scoped to the connected
// wallet and realm, and stale asynchronous responses cannot relabel a character.
export function mountPlayerVerification(root,{profile,account,enabled,world=()=>"v013",onSessionChange=()=>{},verify=verifyPlayerIdentity,logout=endPlayerIdentity,status=playerIdentityStatus}){
 const doc=root.ownerDocument,section=doc.createElement("section"),note=doc.createElement("p"),button=doc.createElement("button"),end=doc.createElement("button");
 section.className="player-verification";section.hidden=true;note.setAttribute("role","status");button.type=end.type="button";button.textContent="Verify player identity";end.textContent="End verified session";section.append(note,button,end);root.prepend(section);
 let busy=false,generation=0,current=null,verified=false;
 const scope=()=>enabled()&&account()&&profile()?.id?{wallet:account(),id:profile().id,world:world()}:null;
 const same=(a,b)=>!!a&&!!b&&a.wallet===b.wallet&&a.id===b.id&&a.world===b.world;
 function paint(){section.hidden=!current;button.disabled=busy||!current;end.disabled=busy||!verified;}
 function sync(){
  const next=scope();
  if(!same(current,next)&& (current||next)){
   generation++;current=next;verified=false;
   note.textContent=next?"Player ID: GH-"+next.id+" · Verification is optional.":"";
  }
  paint();
 }
 async function refresh(){
  sync();if(!current||busy)return;
  const target=current,stamp=++generation;
  try{const p=await status(target.wallet,{world:target.world});if(stamp!==generation||!same(target,scope()))return;
   verified=p?.playerId===target.id;
   note.textContent=verified?"Verified · GH-"+p.playerId+" · "+p.username:"Player ID: GH-"+target.id+" · Verification is optional.";
  }catch{if(stamp===generation&&same(target,scope())){verified=false;note.textContent="Verification unavailable. You can continue anonymously.";}}
  finally{if(stamp===generation)paint();}
 }
 async function run(action){
  sync();if(busy||!current)return;
  const target=current,stamp=++generation;busy=true;verified=false;paint();
  try{
   if(action==="verify"){
    const result=await verify(target.wallet,{world:target.world});
    if(!same(target,scope())||stamp!==generation||result?.playerId!==target.id){await logout();throw Error("Account changed");}
    const p=await status(target.wallet,{world:target.world});
    if(!same(target,scope())||stamp!==generation||p?.playerId!==target.id){await logout();throw Error("Session mismatch");}
    verified=true;note.textContent="Verified · GH-"+p.playerId+" · "+p.username;
   }else{await logout();if(stamp===generation&&same(target,scope()))note.textContent="Verified session ended.";}
  }catch{if(stamp===generation&&same(target,scope()))note.textContent="Verification unavailable. Check Adena or continue playing anonymously.";}
  finally{busy=false;sync();void onSessionChange();}
 }
 button.onclick=()=>void run("verify");end.onclick=()=>void run("logout");return {sync,refresh};
}
