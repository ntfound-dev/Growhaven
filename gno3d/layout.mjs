// Paths and fences are data-driven; collision and render geometry share these coordinates.
export const HOUSES=[{x:-12,z:-6,name:"Farmhouse",variant:false},{x:-19,z:-12,name:"Warehouse",variant:true}];
export const SHOPS=[
 {id:"produce",name:"Harvest Exchange",x:8,z:4.8,w:4.4,d:3.0},
 {id:"seed",name:"Seed & Supply",x:-5.5,z:4.8,w:4.4,d:3.0},
 {id:"tools",name:"Tool Shed",x:-13.5,z:4.8,w:4.4,d:3.0}
];
// Legacy layout reference for existing tests; the active game uses SHOPS.
export const MARKET=SHOPS[0];
export const ROADS=[
 {x:0,z:1,w:43,d:2.6},
 {x:0,z:13,w:3,d:21.4},
 {x:2.35,z:-5.8,w:.88,d:11.0},
 {x:-12,z:-1.75,w:2.4,d:3.1},
 {x:-19,z:-4.75,w:2.4,d:9.1},
 {x:8,z:2.8,w:2.5,d:1.0},
 {x:-5.5,z:2.8,w:2.5,d:1.0},
 {x:-13.5,z:2.8,w:2.5,d:1.0},
 {x:15,z:5.45,w:2.15,d:6.1}
];
export const FENCES=[
 {x:0,z:-11.8,length:15.6,vertical:false},
 {x:-7.8,z:-7.2,length:9.2,vertical:true},
 {x:7.8,z:-7.2,length:9.2,vertical:true},
 {x:-3.225,z:-2.6,length:9.15,vertical:false},
 {x:5.575,z:-2.6,length:4.45,vertical:false}
];
