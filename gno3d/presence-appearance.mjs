// Anonymous presentation only. No wallet, token IDs, ownership or profession.
export const appearancePalette=Object.freeze([0x376c70,0x798eae,0x83a66b,0x9a7650,0xd5ad63,0x687c58,0x78634b,0x986746,0x71856a,0x527b79,0x566c78,0x586b68,0x506b77,0x344a51,0x604936,0xdbb46a]);
export const appearanceSlots=Object.freeze(["top","bottom","head","feet"]);
export function validPresenceAppearance(a){
 return Array.isArray(a)&&a.length===5&&a.every((v,i)=>Number.isInteger(v)&&v>=0&&v<(i===0?8:appearancePalette.length));
}
export function presenceAppearance(yaw,parts){
 if(!Number.isFinite(yaw))return null;
 const facing=((Math.round(yaw/(Math.PI/4))%8)+8)%8;
 const fallback=[0,13,15,14];
 const colors=appearanceSlots.map((slot,i)=>{const index=appearancePalette.indexOf(parts?.[slot]?.[0]?.material?.color?.getHex());return index<0?fallback[i]:index;});
 return [facing,...colors];
}
