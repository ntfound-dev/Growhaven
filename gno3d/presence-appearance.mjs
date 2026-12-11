// Anonymous presentation only. No wallet, token IDs, ownership or profession.
export const appearancePalette=Object.freeze([0x376c70,0x798eae,0x83a66b,0x9a7650,0xd5ad63,0x687c58,0x78634b,0x986746,0x71856a,0x527b79,0x566c78,0x586b68,0x506b77,0x344a51,0x604936,0xdbb46a]);
export const appearanceSlots=Object.freeze(["top","bottom","head","feet"]);
// Cosmetic silhouettes are unverified presentation; founder badge is deliberately excluded.
export const presenceHair=Object.freeze(["","founderHair"]);
export const presenceAccessories=Object.freeze(["","adventurerBackpack","adventurerGlasses","founderBackpack","founderGlasses","founderCape"]);
export function validPresenceAppearance(a){
 return Array.isArray(a)&&[5,7].includes(a.length)&&a.every((v,i)=>Number.isInteger(v)&&v>=0&&v<(i===0?8:i<5?appearancePalette.length:i===5?presenceHair.length:presenceAccessories.length));
}
export function presenceAdornments(a){
 if(!validPresenceAppearance(a)||a.length!==7)return {};
 const hair=presenceHair[a[5]],accessory=presenceAccessories[a[6]];
 return {...(hair?{hair}:{}),...(accessory?{accessory}:{})};
}
export function presenceAppearance(yaw,parts,adornments){
 if(!Number.isFinite(yaw))return null;
 const facing=((Math.round(yaw/(Math.PI/4))%8)+8)%8;
 const fallback=[0,13,15,14];
 const colors=appearanceSlots.map((slot,i)=>{const index=appearancePalette.indexOf(parts?.[slot]?.[0]?.material?.color?.getHex());return index<0?fallback[i]:index;});
 const base=[facing,...colors];
 if(!adornments)return base;
 return [...base,Math.max(0,presenceHair.indexOf(adornments.hair)),Math.max(0,presenceAccessories.indexOf(adornments.accessory))];
}
