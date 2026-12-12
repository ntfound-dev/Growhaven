// Local-only visual mapping from the immutable GH_COS artwork. The portfolio
// is the source of truth; no item is granted or equipped by this renderer.
const styles={
 villageShirt:["top",0x83a66b],villageBottom:["bottom",0x9a7650],strawHat:["head",0xd5ad63],
 adventurerJacket:["top",0x687c58],adventurerTrousers:["bottom",0x78634b],adventurerBoots:["feet",0x986746],adventurerHat:["head",0x71856a],
 adventurerBackpack:["accessory",0xa77e4d],adventurerGlasses:["accessory",0xb8d0cb],
 founderJacket:["top",0x527b79],founderBottom:["bottom",0x566c78],founderBoots:["feet",0x586b68],founderHat:["head",0x506b77],
 founderBackpack:["accessory",0x536e6d],founderGlasses:["accessory",0xb8d0cb],founderHair:["hair",0x79513b],founderBadge:["accessory",0xd5ad58],founderCape:["accessory",0x557c7b]
};
export function outfitFromPortfolio(portfolio){
 const result={};
 if(!portfolio?.created)return result;
 for(const item of portfolio.items){
  const spec=styles[item.kind];
  if(!spec||spec[0]!==item.slot)throw Error("Unknown cosmetic class or slot");
  if(!item.equipped)continue;
  if(result[item.slot])throw Error("Conflicting equipped slot");
  result[item.slot]={kind:item.kind,color:spec[1]};
 }
 return result;
}
// Mesh references belong to the local player only. Clone shared materials
// once so no NPC or held tool changes color. Preserve animation transforms.
export function attachCosmeticRig(T,{body,parts,box,mesh,ownFactoryMaterials=false}){
 const defaults=new Map(),owned=new Set();
 for(const list of Object.values(parts))for(const object of list){
  if(defaults.has(object))continue;
  if(!object?.material?.color||Array.isArray(object.material))throw Error("Invalid avatar mesh");
  const original=object.material,material=original.clone();object.material=material;owned.add(material);
  defaults.set(object,{color:material.color.getHex(),original});
 }
 const adornments=new T.Group();adornments.name="adornments";body.add(adornments);
 // Scene factories may return globally cached materials. Never dispose those.
 const own=m=>{if(!ownFactoryMaterials)m.material=m.material.clone();return m;};
 const addBox=(...args)=>own(box(...args));
 const addMesh=(...args)=>own(mesh(...args));
 const adorn=(kind,color)=>{
  const g=new T.Group();adornments.add(g);
  const pivot=body.getObjectByName?.("headPivot");
  if(pivot&&(kind.endsWith("Glasses")||kind==="founderHair")){

   g.position.y=-pivot.position.y;
   const mount=new T.Group();mount.position.y=pivot.position.y;
   adornments.add(mount);mount.add(g);
   mount.userData.followHead=true;
  }
  if(kind.endsWith("Backpack")){
   addBox(g,0,.91,-.32,.43,.48,.23,color);addBox(g,0,1.07,-.44,.40,.12,.07,0xd3b17c);
   for(const x of [-.16,.16])addBox(g,x,.91,.21,.065,.49,.035,color);
  }else if(kind.endsWith("Glasses")){
   for(const x of [-.12,.12]){
    addBox(g,x,1.46,.30,.18,.12,.045,0x604e39);addBox(g,x,1.46,.328,.14,.08,.015,color);
   }
   addBox(g,0,1.46,.30,.08,.035,.045,0x604e39);
  }else if(kind==="founderBadge"){
   addMesh(g,new T.CylinderGeometry(.075,.075,.025,12),color,.17,1.07,.23).rotation.x=Math.PI/2;
  }else if(kind==="founderCape"){
   addBox(g,0,.92,-.24,.53,.69,.07,color);addBox(g,0,1.22,-.24,.55,.07,.08,0xebc76c);
  }else if(kind==="founderHair"){
   addMesh(g,new T.SphereGeometry(.29,12,8,0,Math.PI*2,0,Math.PI*.46),color,0,1.46,0);
   addBox(g,0,1.48,-.19,.38,.20,.19,color);
  }
 };
 const clear=()=>{for(const child of [...adornments.children]){child.traverse(o=>{if(o.isMesh){o.geometry?.dispose();o.material?.dispose();}});adornments.remove(child);}};
 let previous=null;
 function applyOutfit(outfit){
   const key=JSON.stringify(outfit);if(key===previous)return;
   for(const [obj,record] of defaults)obj.material.color.setHex(record.color);
   clear();
   for(const [slot,item] of Object.entries(outfit)){
    for(const obj of parts[slot]??[])obj.material.color.setHex(item.color);
    if(slot==="accessory"||(slot==="hair"&&!parts.hair?.length))adorn(item.kind,item.color);
   }
   previous=key;
 }
 return {
  apply(portfolio){applyOutfit(outfitFromPortfolio(portfolio));},
  applyAdornments(names){
   const outfit={};for(const slot of ["hair","accessory"]){const kind=names?.[slot],spec=styles[kind];if(kind&&kind!=="founderBadge"&&spec?.[0]===slot)outfit[slot]={kind,color:spec[1]};}
   applyOutfit(outfit);
  },
  destroy(){clear();body.remove(adornments);for(const [obj,record] of defaults)obj.material=record.original;for(const material of owned)material.dispose();defaults.clear();}
 };
}
