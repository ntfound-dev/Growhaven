import {ASSET_CATALOG} from "./asset-catalog.mjs";
for(const item of ASSET_CATALOG){
 const card=document.createElement("article"),img=document.createElement("img"),name=document.createElement("h3"),desc=document.createElement("p");
 card.className="asset-tile";img.src=item.image;img.alt="";img.width=320;img.height=320;img.loading="lazy";name.textContent=item.name;desc.textContent=item.description;
 card.append(img,name,desc);document.getElementById(item.status==="grc721-candidate"?"productive":"planned").append(card);
}
