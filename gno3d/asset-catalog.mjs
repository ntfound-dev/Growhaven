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
    "status": "conditional",
    "description": "Unique plot if transferable ownership is needed.",
    "image": "./assets/nft/land.svg"
  },
  {
    "kind": "facility",
    "name": "Production facility",
    "status": "conditional",
    "description": "Building identity, level and capacity if individually transferable.",
    "image": "./assets/nft/facility.svg"
  },
  {
    "kind": "tool",
    "name": "Farm tools",
    "status": "conditional",
    "description": "Unique equipment if level and durability matter.",
    "image": "./assets/nft/tool.svg"
  },
  {
    "kind": "vehicle",
    "name": "Farm vehicle",
    "status": "conditional",
    "description": "Individual vehicle if level, durability and specialized work are implemented.",
    "image": "./assets/nft/vehicle.svg"
  },
  {
    "kind": "cosmetic",
    "name": "Unique cosmetics",
    "status": "optional",
    "description": "Personalization; may be an ordinary entitlement instead of an NFT.",
    "image": "./assets/nft/cosmetic.svg"
  }
].map(Object.freeze));
export function assetArtwork(kind){
 const item=ASSET_CATALOG.find(x=>x.kind===kind&&x.status==="grc721-candidate");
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
