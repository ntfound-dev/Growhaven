import {createChatBubble} from "../village/chat-bubble.mjs";
import {mountLocalChat} from "../village/local-chat.mjs";
import {createPresence} from "../village/village-presence.mjs";
import {presenceAppearance} from "../player/presence-appearance.mjs";
import {estateWirePosition,createEstatePeers} from "./estate-presence-peers.mjs";
import {WORLD_V015_REALM} from "../chain/onboarding-v015.mjs";
import {validAddress,GNO_CHAIN_ID} from "../chain/gno-rpc.mjs";
export function estatePresenceOwner(scope){
 return scope?.realm===WORLD_V015_REALM&&scope.chainId===GNO_CHAIN_ID&&validAddress(scope.account)?scope.account:null;
}
// The actual owner can join the same anonymous room as visitors. The room
// never assigns a host badge, authenticates identity or authorizes gameplay.
export function mountOwnerEstatePresence({T,scene,edge,position,yaw,parts,adornments,activity,scope,host,button,status,localNode=null,presenceFactory=createPresence}){
 const doc=host.ownerDocument;
 if(!button&&!status){
  const group=doc.createElement("div");group.className="estate-presence-menu";
  button=doc.createElement("button");button.type="button";
  status=doc.createElement("span");status.setAttribute("role","status");
  group.append(button,status);host.append(group);
 }else{
  if(!button){button=doc.createElement("button");button.type="button";host.append(button);}
  if(!status){status=doc.createElement("span");status.setAttribute("role","status");host.append(status);}
 }
 button.textContent="Join estate guests";button.disabled=true;button.setAttribute("aria-pressed","false");status.textContent="Solo";
 const peers=createEstatePeers(T,scene,edge);let account=null,client=null,verifiedChat=false;
 const bubble=localNode?createChatBubble(T,localNode):null;
 const composer=mountLocalChat(host,{client:()=>client,onIdentity:value=>{verifiedChat=value;},onMute:value=>peers.mute(value)});
 function stop(){client?.stop();client=null;account=null;peers.clear();bubble?.clear();composer.sync();button.textContent="Join estate guests";button.setAttribute("aria-pressed","false");status.textContent="Solo";}
 button.onclick=()=>{const current=estatePresenceOwner(scope());if(!current)return;if(client?.active()){stop();return;}stop();account=current;
  client=presenceFactory({world:"v015",estateOwner:account,identityWallet:()=>verifiedChat?estatePresenceOwner(scope())??"":null,onVisitors:peers.update,onChat:message=>{if(message)bubble?.update(message);else bubble?.clear();},onStatus:message=>{composer.sync();status.textContent=message;button.textContent=client?.active()?"Leave estate guests":"Join estate guests";button.setAttribute("aria-pressed",String(!!client?.active()));}});client.start();};
 const hide=()=>{if(doc.hidden)stop();};doc.addEventListener("visibilitychange",hide);globalThis.addEventListener("pagehide",stop);
 return {tick(now,dt){const current=estatePresenceOwner(scope());if(account&&account!==current)stop();button.disabled=!current;if(!client?.active())return;
  const wire=estateWirePosition(position(),edge);void client.tick(wire.x,wire.z,now,()=>presenceAppearance(yaw(),parts,adornments?.(),activity?.()??"idle"));
  peers.tick(now,dt);bubble?.tick(now);
 },destroy(){stop();composer.destroy();button.onclick=null;button.disabled=true;doc.removeEventListener("visibilitychange",hide);globalThis.removeEventListener("pagehide",stop);}};
}
