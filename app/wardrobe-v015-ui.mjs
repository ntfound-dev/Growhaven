// Candidate wardrobe: uses actual NFT artwork and ownership reads only.
// The game renderer is not changed; equipped state comes from the chain.
const slots=["hair","head","top","bottom","feet","accessory"];
const label=s=>s.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
export function mountWardrobeV015(root,{readMetadata,onEquip,onUnequip,onRestore}={}){
 let revision=0,selected="head",preview=null;
 function render({portfolio,ready=false,busy=false,characterId=0}){
  const current=++revision;
  preview?.destroy();preview=null;
  root.replaceChildren();root.classList.add("profession-v015","wardrobe-v015");
  root.append(node("h2","Wardrobe"),node("p","Customize your character with owned cosmetics. Outfits do not increase Coin income.","v015-muted"));
  if(!portfolio?.created){root.append(node("p","Create your character first."));return;}
  const body=node("div",null,"v015-wardrobe-body"),portrait=node("section",null,"v015-character");
  portrait.append(node("h3","Your character"));
  const loadArt=async(target,collection,id,kind,slot)=>{
   if(typeof readMetadata!=="function")return;
   try{
    const m=await readMetadata(collection,id);
    if(revision!==current)return;
    if(collection==="GH_COS"&&(m.properties.kind!==kind||m.properties.slot!==slot))throw Error("NFT metadata mismatch");
    const pattern=collection==="GH_CHAR"?/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/:/^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+={0,2}$/;
    if(typeof m.image!=="string"||m.image.length>1000000||!pattern.test(m.image))throw Error("Invalid artwork");
    const img=node("img");img.src=m.image;img.alt=m.name;img.loading="lazy";img.decoding="async";target.replaceChildren(img);
   }catch{if(revision===current)target.replaceChildren(node("span","Artwork unavailable","v015-muted"));}
  };
  const frame=node("div","Character NFT","v015-portrait");
  if(characterId>0)void loadArt(frame,"GH_CHAR",characterId);
  portrait.append(frame,node("p","Character identity NFT · Non-transferable","v015-muted"));
  const stage=node("div",null,"v015-model");portrait.append(stage);
  const showModel=async()=>{try{
   const metadata=characterId>0&&typeof readMetadata==="function"?await readMetadata("GH_CHAR",characterId):null;
   if(!metadata||!["male","female"].includes(metadata.properties?.gender))return;
   const {createWardrobePreview}=await import("./wardrobe-preview-v015.mjs");
   if(current!==revision)return;
   preview=createWardrobePreview(stage,metadata.properties.gender);preview.apply(portfolio);
  }catch{if(current===revision){preview?.destroy();preview=null;stage.replaceChildren(node("p","3D preview unavailable.","v015-muted"));}}};
  void showModel();
  const equipped=node("ul",null,"v015-equipped");
  for(const slot of slots){
   const item=portfolio.items.find(x=>x.slot===slot&&x.equipped);
   equipped.append(node("li",label(slot)+": "+(item?label(item.kind):"Default")));
  }
  portrait.append(equipped);
  const restore=node("button","Restore default","v015-action");restore.type="button";restore.disabled=!ready||busy||!portfolio.items.some(x=>x.equipped)||typeof onRestore!=="function";restore.onclick=()=>onRestore?.();portrait.append(restore);
  const closet=node("section",null,"v015-closet"),nav=node("div",null,"v015-slots");nav.setAttribute("role","group");nav.setAttribute("aria-label","Wardrobe slots");
  for(const slot of slots){const button=node("button",label(slot));button.type="button";button.setAttribute("aria-pressed",String(selected===slot));button.onclick=()=>{selected=slot;render({portfolio,ready,busy,characterId});root.querySelector(".v015-slots [aria-pressed=true]")?.focus();};nav.append(button);}
  closet.append(nav);
  const grid=node("div",null,"v015-clothing");
  for(const item of portfolio.items.filter(x=>x.slot===selected)){
   const card=node("article",null,"v015-garment"),art=node("div",label(item.kind),"v015-garment-art");
   void loadArt(art,"GH_COS",item.id,item.kind,item.slot);
   card.append(art,node("strong",label(item.kind)),node("small","#"+item.id+(item.equipped?" · Equipped":"")));
   const action=node("button",item.equipped?"Unequip":"Equip","v015-action");action.type="button";
   action.disabled=!ready||busy||typeof(item.equipped?onUnequip:onEquip)!=="function";
   action.onclick=()=>item.equipped?onUnequip?.(slots.indexOf(item.slot)):onEquip?.(item.id);
   card.append(action);grid.append(card);
  }
  if(!grid.children.length)grid.append(node("p","No owned cosmetics in this slot.","v015-muted"));
  closet.append(grid);body.append(portrait,closet);root.append(body);
  if(!ready)root.append(node("p","Wardrobe changes are unavailable until release activation.","v015-muted"));
 }
 return {render,destroy(){revision++;preview?.destroy();preview=null;root.replaceChildren();}};
}
