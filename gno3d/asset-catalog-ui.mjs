import {ASSET_CATALOG} from "./asset-catalog.mjs";
for(const item of ASSET_CATALOG){
 const card=document.createElement("section"),img=document.createElement("img"),name=document.createElement("h3"),status=document.createElement("span"),desc=document.createElement("p");
 card.className="asset-tile";img.src=item.image;img.alt=item.name+" class artwork";img.width=320;img.height=320;img.loading="lazy";name.textContent=item.name;status.className="pill";
 status.textContent=item.status==="grc721-candidate"?"GRC721 candidate":item.status==="conditional"?"Conditional NFT":"Optional entitlement";
 desc.textContent=item.description;card.append(img,name,status,desc);document.getElementById(item.status==="grc721-candidate"?"productive":"planned").append(card);
}
