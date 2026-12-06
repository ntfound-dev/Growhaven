// Paths and fences are data-driven; collision and render geometry share these coordinates.
export const HOUSES=[{x:-12,z:-6,name:"Farmhouse",variant:false},{x:-19,z:-12,name:"Warehouse",variant:true}];
// The house faces the road at its eastern end, with the same approach as Storage.
export const FULL_FARMHOUSE=Object.freeze({...HOUSES[0],x:20.5,z:-6});
export const farmHouses=full=>full?[FULL_FARMHOUSE,HOUSES[1]]:HOUSES;
export const SHOPS=[
 {id:"produce",name:"Harvest Exchange",x:8,z:4.8,w:4.4,d:3.0},
 {id:"seed",name:"Seed & Supply",x:-5.5,z:4.8,w:4.4,d:3.0},
 {id:"tools",name:"Tool Shed",x:-13.5,z:4.8,w:4.4,d:3.0},
 {id:"poultry",name:"Egg & Poultry",x:-4,z:10.5,w:4.4,d:3.0},
 {id:"cafe",name:"The Farm Kitchen",x:4,z:10.5,w:4.4,d:3.0}
];
// World Full trades at Village Market; practice and legacy worlds keep local shops.
export const farmShops=full=>full?SHOPS.filter(s=>s.id!=="seed"&&s.id!=="produce"):SHOPS;
// Legacy layout reference for existing tests; the active game uses SHOPS.
export const MARKET=SHOPS[0];
export const COOP={x:-5,z:18,w:6,d:5};
// Every branch ends at a real destination and overlaps the main route at its junction.
export const ROADS=[
 {"id":"main","x":-1.95,"z":1,"w":36.5,"d":2.6},
 {"id":"farm-gate","x":2.35,"z":-1.35,"w":1.55,"d":2.5},
 {"id":"farmhouse","x":-12,"z":-1.665,"w":2.25,"d":3.03},
 {"id":"warehouse","x":-19,"z":-4.665,"w":2.25,"d":9.03},
 {"id":"produce","x":8,"z":2.69,"w":2.4,"d":1.18},
 {"id":"seed","x":-5.5,"z":2.69,"w":2.4,"d":1.18},
 {"id":"tools","x":-13.5,"z":2.69,"w":2.4,"d":1.18},
 {"id":"cattle","x":15,"z":5.29,"w":2.15,"d":6.38},
 {"id":"pond","x":-8.75,"z":5.85,"w":1.3,"d":7.5},
 {"id":"village-lane","x":0,"z":8.45,"w":1.5,"d":12.7},
 {"id":"village-shops","x":0,"z":8.5,"w":9.2,"d":0.9},
 {"id":"coop-lane","x":-2.5,"z":14.8,"w":6.2,"d":1.0}
];
export const FENCES=[
 {x:0,z:-11.8,length:15.6,vertical:false},
 {x:-7.8,z:-7.2,length:9.2,vertical:true},
 {x:7.8,z:-7.2,length:9.2,vertical:true},
 {x:-3.225,z:-2.6,length:9.15,vertical:false},
 {x:5.575,z:-2.6,length:4.45,vertical:false}
];

// World Full extends the same main lane to the boundary gate.
export const FULL_VILLAGE_LANE=Object.freeze({id:"village-lane",x:0,z:13.825,w:2.2,d:23.55});
// Pedestrian paths for the two reserved field blocks, connected to the main road.
export const RESERVE_LANES=Object.freeze([-9.7,9.7].map((x,i)=>Object.freeze({id:"reserve-lane-"+i,x,z:-7.65,w:1.0,d:14.7})));
// Gate-side paths are starter-workspace-only and connect to the village lane.
export const GATE_FIELD_LANES=Object.freeze([
 {id:"gate-field-lane-west",x:-5.75,z:18.7,w:11.5,d:.85},
 {id:"gate-field-lane-east",x:4.95,z:17.4,w:9.9,d:.85}
].map(Object.freeze));
export const EAST_MEADOW_LANES=Object.freeze([
 {id:"east-meadow-lane",x:17.4,z:11.1,w:.9,d:18.2},
 {id:"east-meadow-connector",x:13.5,z:17.4,w:8.1,d:.85}
].map(Object.freeze));
export const farmRoads=full=>full?[...ROADS.filter(r=>r.id!=="seed"&&r.id!=="produce").map(r=>{
 if(r.id==="village-lane")return FULL_VILLAGE_LANE;
 if(r.id==="main")return {...r,x:.7,w:41.8};
 if(r.id==="farmhouse")return {...r,x:FULL_FARMHOUSE.x};
 return r;
}),...RESERVE_LANES,...GATE_FIELD_LANES,...EAST_MEADOW_LANES]:ROADS;
