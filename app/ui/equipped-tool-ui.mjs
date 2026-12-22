import {readNftPortfolio} from "../chain/nft-portfolio.mjs";
import {marketArt} from "../market/market-art.mjs";
// Read-only: the portfolio reports the equipped tool, not all owned tools.
export function mountEquippedToolView({doc,dialog,controller,getFarmerEquipment}){
 const root=doc.getElementById("journal-nft-tools"),result=doc.getElementById("journal-nft-tool-result"),check=doc.getElementById("journal-nft-tool-check");
 let key="",generation=0;
 const scopeKey=()=>{const s=controller.state().scope;return s?s.realm+":"+s.account:"";};
 function reset(){generation++;key=scopeKey();result.textContent="Check your equipped tool.";check.disabled=false;}
 function update(visible){root.hidden=!visible;if(key!==scopeKey())reset();}
 dialog.addEventListener("close",()=>{root.open=false;reset();});
 check.onclick=async()=>{
  const s=controller.state(),scope=s.scope;if(!scope||root.hidden||!dialog.open||check.disabled)return;
  const id=++generation,accountKey=scopeKey();check.disabled=true;result.textContent="Checking equipped tool…";
  const current=()=>id===generation&&dialog.open&&accountKey===scopeKey();
  try{
   const carried=scope.realm==="stellar"?getFarmerEquipment?.()?.carriedId:null;
   const tool=scope.realm==="stellar"?s.profile?.equipmentItems?.find(item=>item.id===carried):
    (await readNftPortfolio(scope.account,{realm:scope.realm})).assets.find(asset=>asset.collection==="GH_TOOL");
   if(!current())return;
   if(!tool){result.textContent="No NFT tool equipped.";return;}
   const row=doc.createElement("div"),image=doc.createElement("img"),copy=doc.createElement("div"),title=doc.createElement("strong"),info=doc.createElement("p"),meter=doc.createElement("meter");
   row.className="equipped-tool-row";image.src=marketArt("tool");image.alt="";title.textContent="Tool #"+tool.id;info.textContent=tool.uses+" / "+(tool.max??10)+" uses remaining";meter.min=0;meter.max=tool.max??10;meter.value=tool.uses;meter.setAttribute("aria-label","Tool uses remaining");copy.append(title,info,meter);row.append(image,copy);result.replaceChildren(row);
  }catch{if(current())result.textContent="Tool ownership unavailable. Check your connection and try again.";}
  finally{if(current())check.disabled=false;}
 };
 return {update};
}
