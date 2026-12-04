// Presentation only. Ownership comes from validated chain reads.
export const ASSET_CATALOG=Object.freeze([
  {
    "kind": "hen",
    "name": "Hen",
    "status": "grc721-candidate",
    "description": "Feed with corn and collect eggs.",
    "image": "./assets/nft/hen.svg"
  },
  {
    "kind": "cow",
    "name": "Cow",
    "status": "grc721-candidate",
    "description": "Feed with corn; collect milk and fertilizer.",
    "image": "./assets/nft/cow.svg"
  },
  {
    "kind": "land",
    "name": "Farmland",
    "status": "grc721-candidate",
    "description": "One transferable paid land expansion right; base plots remain protected.",
    "image": "./assets/nft/land.svg"
  },
  {
    "kind": "facility",
    "name": "Production facility",
    "status": "grc721-candidate",
    "description": "One paid primary-business capacity unit, with role and transfer restrictions.",
    "image": "./assets/nft/facility.svg"
  },
  {
    "kind": "tool",
    "name": "Farm tools",
    "status": "grc721-candidate",
    "description": "Equipped tool with consumable durability and a work-time reduction.",
    "image": "./assets/nft/tool.svg"
  },
  {
    "kind": "vehicle",
    "name": "Farm vehicle",
    "status": "grc721-candidate",
    "description": "Farm cart with durability, repair and a wood-gathering cooldown reduction.",
    "image": "./assets/nft/vehicle.svg"
  },
  {
    "kind": "cosmetic",
    "name": "Unique cosmetics",
    "status": "entitlement",
    "description": "Personalization rights, including an earned badge and optional GROW purchases; no production bonus.",
    "image": "./assets/nft/cosmetic.svg"
  }
].map(Object.freeze));
export function assetArtwork(kind){
 const item=ASSET_CATALOG.find(x=>x.kind===kind&&["hen","cow"].includes(x.kind));
 if(!item)throw Error("Unknown productive asset artwork");return item;
}
export function renderProductiveAsset(parent,asset,{account}={}){
 const art=assetArtwork(asset.kind);
 const card=document.createElement("article"),img=document.createElement("img"),body=document.createElement("div"),title=document.createElement("strong"),detail=document.createElement("p");
 card.className="productive-card";img.src=art.image;img.alt=art.name;img.width=80;img.height=80;img.loading="lazy";
 title.textContent=art.name+" #"+asset.id;
 detail.textContent=asset.owner+(asset.owner===account?" (yours)":"")+" · "+(asset.ready?new Date(asset.ready*1000).toLocaleString():"Idle");
 body.append(title,detail);card.append(img,body);parent.append(card);
}
