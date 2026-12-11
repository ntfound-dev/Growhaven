// Anonymous presentation only. No wallet, token IDs, ownership or profession.
export const appearancePalette=Object.freeze([0x376c70,0x798eae,0x83a66b,0x9a7650,0xd5ad63,0x687c58,0x78634b,0x986746,0x71856a,0x527b79,0x566c78,0x586b68,0x506b77,0x344a51,0x604936,0xdbb46a]);
export const appearanceSlots=Object.freeze(["top","bottom","head","feet"]);
// Cosmetic silhouettes are unverified presentation; founder badge is deliberately excluded.
export const presenceHair=Object.freeze(["","founderHair"]);
export const presenceAccessories=Object.freeze(["","adventurerBackpack","adventurerGlasses","founderBackpack","founderGlasses","founderCape"]);
export const presenceActivities=Object.freeze(["idle","plant","water","harvest","care","feed","milk","cook","craft","sit"]);
export function validPresenceAppearance(a){
 return Array.isArray(a)&&[5,7,8].includes(a.length)&&a.every((v,i)=>Number.isInteger(v)&&v>=0&&v<(i===0?8:i<5?appearancePalette.length:i===5?presenceHair.length:i===6?presenceAccessories.length:presenceActivities.length));
}
export function presenceActivity(a){return validPresenceAppearance(a)&&a.length===8?presenceActivities[a[7]]:"idle";}
export function visualActivity(action){
 if(action==="plant")return "plant";
 if(["water","fillWater","beeWater"].includes(action))return "water";
 if(["harvest","honey","collectEggs","collect"].includes(action))return "harvest";
 if(["feed","feedHens","beeFeed"].includes(action))return "feed";
 if(action==="milk")return "milk";
 if(["fertilize","spray","treat","clean","beeCare","beeTreat","smokeHive"].includes(action))return "care";
 if(["cook","chop","brew","bake","serve","eat","drink"].includes(action))return "cook";
 if(["hammer","forge","saw","assemble"].includes(action))return "craft";
 return action==="sit"?"sit":"idle";
}
// Render only a sampled, anonymous gesture. No item, amount or transaction.
export function presencePose(activity,now,walking){
 const wave=Math.sin(now/130),stride=walking?Math.sin(now/95)*.55:0;
 if(walking||activity==="idle")return {tilt:0,legs:[stride,-stride],arms:[-stride*.7,stride*.7]};
 const poses={plant:[.45,-.8,-.65],water:[.22,-.25,-1.0],harvest:[.48,-.48,-.9],care:[.3,-.6,-.7],feed:[.20,-.35,-.85],milk:[.5,-.7,-.7],cook:[.13,-.75,-.85],craft:[.18,-.35,-1.15],sit:[0,-.2,-.2]};
 const [tilt,left,right]=poses[activity]??poses.plant;
 return {tilt,legs:activity==="sit"?[-.75,-.75]:[0,0],arms:[left+wave*.12,right+wave*.3]};
}
export function presenceAdornments(a){
 if(!validPresenceAppearance(a)||a.length<7)return {};
 const hair=presenceHair[a[5]],accessory=presenceAccessories[a[6]];
 return {...(hair?{hair}:{}),...(accessory?{accessory}:{})};
}
export function presenceAppearance(yaw,parts,adornments,activity){
 if(!Number.isFinite(yaw))return null;
 const facing=((Math.round(yaw/(Math.PI/4))%8)+8)%8;
 const fallback=[0,13,15,14];
 const colors=appearanceSlots.map((slot,i)=>{const index=appearancePalette.indexOf(parts?.[slot]?.[0]?.material?.color?.getHex());return index<0?fallback[i]:index;});
 const base=[facing,...colors];
 if(!adornments&&activity===undefined)return base;
 const outfit=[...base,Math.max(0,presenceHair.indexOf(adornments?.hair)),Math.max(0,presenceAccessories.indexOf(adornments?.accessory))];
 return activity===undefined?outfit:[...outfit,Math.max(0,presenceActivities.indexOf(activity))];
}
