// One visual system, distinct surroundings. No gameplay coordinates here.
const profile=(id,options)=>Object.freeze({id,...options,trees:Object.freeze(options.trees),heights:Object.freeze(options.heights),palette:Object.freeze(options.palette.map(Object.freeze)),water:options.water?Object.freeze(options.water):null});
export const LANDSCAPES=Object.freeze({
 farmer:profile("farmer",{detail:"fields",seed:5317,heights:[9,15,24],roughness:.36,offset:1.1,palette:[[0x8fa85b,0x668744],[0x9bac78,0x73946a],[0x94b1b2,0x769b99]],trees:[0,0,1,0,3],woodland:1,grass:0xe7f1c9,grassHue:.232,flowerRate:3,water:null}),
 rancher:profile("rancher",{detail:"meadow",seed:93217,heights:[5,11,18],roughness:.20,offset:2.2,palette:[[0xb3b579,0x889c55],[0xa2b287,0x789e76],[0x9fb9be,0x80a0a6]],trees:[0,1,1,0,2],woodland:.32,grass:0xf5e7b2,grassHue:.203,flowerRate:7,water:{kind:"lake",angle:1.3,half:.68,inner:40,outer:68,color:0x79a9a9}}),
 chef:profile("chef",{detail:"garden",seed:631,heights:[7,17,26],roughness:.42,offset:.7,palette:[[0x92b17c,0x699b72],[0x84a6a4,0x5d8c8e],[0x93b6c1,0x759ba9]],trees:[3,0,3,1,0],woodland:.75,grass:0xe4f4ce,grassHue:.245,flowerRate:2,water:{kind:"sea",angle:-.72,half:.93,inner:38,outer:119,color:0x75b5c9}}),
 craftsman:profile("craftsman",{detail:"quarry",seed:829,heights:[18,29,42],roughness:1.7,offset:3.5,palette:[[0x7c8b72,0x697a68],[0x92928b,0x666d70],[0x8c9dad,0x697f91]],trees:[2,2,2,1,0],woodland:1,grass:0xd5dfbf,grassHue:.218,flowerRate:9,water:null}),
 village:profile("village",{detail:"garden",seed:441,heights:[14,25,36],roughness:1,offset:0,palette:[[0x76956b,0x547e58],[0x759896,0x527a82],[0x8da9b4,0x678a9e]],trees:[0,1,2,3],woodland:.8,grass:0xf0f3db,grassHue:.225,flowerRate:3,water:{kind:"sea",angle:0,half:.77,inner:41,outer:118,color:0x6fa6b7}})
});
export function landscapeProfile(role="village"){const key=String(role).toLowerCase();return LANDSCAPES[key==="starter"?"farmer":key]??LANDSCAPES.village;}
export function landscapeTreeVariant(profile,variant){const n=profile.trees.length;return profile.trees[((Math.trunc(variant)%n)+n)%n];}
export function angularDistance(a,b){return Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));}

// The shore and its bank use the same curve, avoiding overlapping surfaces.
export function shoreRadius(water,angle){return water.inner+1.3*Math.sin(angle*10)+.9*Math.cos(angle*17);}
export function waterOuterRadius(water,fraction){return water.kind==="lake"?water.outer-9*Math.pow(Math.abs(fraction*2-1),3):water.outer;}
