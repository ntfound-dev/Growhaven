import {ASSET_CATALOG} from "./asset-catalog.mjs";
for(const item of ASSET_CATALOG){
 const card=document.createElement("section"),img=document.createElement("img"),name=document.createElement("h3"),status=document.createElement("span"),desc=document.createElement("p");
 card.className="asset-tile";img.src=item.image;img.alt=item.name+" class artwork";img.width=320;img.height=320;img.loading="lazy";name.textContent=item.name;status.className="pill";
 status.textContent=item.status==="grc721-candidate"?"GRC721 candidate":"Cosmetic entitlement";
 desc.textContent=item.description;card.append(img,name,status,desc);document.getElementById(item.status==="grc721-candidate"?"productive":"planned").append(card);
}

import {WORLD_FULL_NFT_LIVE,readNftPortfolio} from "./chain/nft-portfolio.mjs";
const form=document.getElementById("portfolio-form"),input=document.getElementById("portfolio-address"),btn=document.getElementById("portfolio-read"),status=document.getElementById("portfolio-status"),list=document.getElementById("portfolio-list");
const full=WORLD_FULL_NFT_LIVE&&new URLSearchParams(location.search).get("realm")==="full";
if(full){input.disabled=false;btn.disabled=false;status.textContent="Read the verified World Full portfolio by public address.";}
form.addEventListener("submit",async e=>{
 e.preventDefault();if(!full)return;
 btn.disabled=true;list.replaceChildren();status.textContent="Reading Onyx portfolio…";
 try{
  const result=await readNftPortfolio(input.value.trim());
  if(!result.claimed){status.textContent="No claimed farm on World Full.";return;}
  status.textContent="Read-only portfolio · block "+result.height+" (reads may span blocks)";
  for(const item of result.assets){const p=document.createElement("p");p.textContent=item.label;list.append(p);}
  const p=document.createElement("p");p.textContent="Active cosmetic: "+result.cosmetics.active+" · available: "+result.cosmetics.owned.join(", ");list.append(p);
 }catch(e){status.textContent=String(e.message??e);}
 finally{btn.disabled=false;}
});
