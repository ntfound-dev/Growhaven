// Measured decorative zones, independent of Three.js.
import {ESTATE_LANE_WIDTH} from "./profession-estates.mjs";
import {overlapsPavement} from "./environment.mjs";
import {blocked} from "./rooms.mjs";
const fixture=(kind,x,z,r,args=[])=>({kind,x,z,r,args});
export function estateLandscape(role){
 if(role==="Chef")return [
  fixture("teaShelter",4.8,-18,2.65),fixture("pantryShelter",-20,-17,2.65),fixture("recipeWell",-4.5,-20,1.25),
  fixture("gardenTable",-18,14,1.9),fixture("gardenTable",-18,19,1.9),
  fixture("flowers",-21,14,1.2,[Math.PI/2,1.9]),fixture("flowers",-21,19,1.2,[Math.PI/2,1.9]),
  fixture("lamp",-14.8,16.5,.35),
  fixture("bench",7,1,1.1,[-Math.PI/2]),
  ...[-2,4].map(z=>fixture("flowers",7,z,1.3,[Math.PI/2,2.2])),
  ...[-2,1,4].map(z=>fixture("flowers",4,z,1.3,[Math.PI/2,2.2])),
  ...[4,7].map(x=>fixture("lamp",x,5.7,.35))
 ];
 if(role==="Craftsman")return [
  fixture("timberShelter",-19,13,2.7),fixture("timber",-19,19,1.9),
  fixture("crate",-16,17,.72,[1.2]),fixture("barrel",-21.5,17,.5),
  fixture("displayShelter",20.5,-5,2.6),fixture("warehouseShelter",-3,-18,2.65),fixture("forgeShelter",20,-17,2.65),fixture("crate",20.5,0,.72,[1.2]),fixture("barrel",22,0,.5),...[11,15.5].map(z=>fixture("timber",-8,z,1.9)),
  ...[-10,-6].map(x=>fixture("lamp",x,9,.35)),
  fixture("bench",-17,-3.5,1.1),
  fixture("crate",16,-17,.72,[1.2]),fixture("barrel",18,-17,.5)
 ];
 return [];
}
// Workstations and seating need their own paved approach; scenery does not.
const accessKinds=new Set(["teaShelter","pantryShelter","recipeWell","gardenTable","timberShelter","displayShelter","warehouseShelter","forgeShelter"]);
export const estateAccessFixture=f=>accessKinds.has(f.kind);
const fixtureKey=f=>f.kind+":"+f.x+":"+f.z;

// An access path can touch only the explicitly served landmark's footprint.
// All other fixture/road intersections remain conflicts.
export function estateFixturePathConflicts(fixtures,paved){
 return fixtures.filter(f=>overlapsPavement(paved.filter(p=>!p.accessFor?.includes(fixtureKey(f))),f.x,f.z,f.r));
}
// Connect only placed workstations. Reserve their approaches before placing scenery.
export function estateAccessPaths(estate,placed){
 const paths=[];
 function lane(targets,...points){
  for(let i=1;i<points.length;i++){
   const [ax,az]=points[i-1],[bx,bz]=points[i];
   if(ax!==bx||az!==bz)paths.push({ax,az,bx,bz,w:ESTATE_LANE_WIDTH,accessFor:targets.map(fixtureKey)});
  }
 }
 const junction=estate.roads[0].bz;
 const west=estate.home.x;
 const east=estate.roads.at(-1);
 const reserve=estate.reserve;
 lane([],[reserve.x,junction],[reserve.x,reserve.z-reserve.d/2]);
 const garden=placed.filter(f=>f.kind==="gardenTable");
 if(garden.length){
  const end=estate.roads.at(-1);
  const aisle=garden[0].x+2.05;
  lane(garden,[end.bx,end.bz],[aisle,end.bz]);
  lane(garden,[aisle,garden[0].z],[aisle,garden.at(-1).z]);
 }
 for(const f of placed){
  const {x,z,kind}=f,front=z+2.2;
  switch(kind){
   case "pantryShelter":lane([f],[estate.roads[1].bx,junction],[x+3,junction],[x+3,front],[x,front],[x,z+1.4]);break;
   case "teaShelter":lane([f],[0,front],[x,front],[x,z+1.4]);break;
   case "recipeWell":lane([f],[0,z+2],[x,z+2],[x,z+1.2]);break;
   case "warehouseShelter":lane([f],[x,junction],[x,z+1.4]);break;
   case "displayShelter":lane([f],[east.bx,front],[x,front],[x,z+1.4]);break;
   case "forgeShelter":lane([f],[east.bx,east.bz],[east.bx,front+1.2],[x,front+1.2],[x,z+1.4]);break;
   case "timberShelter":
    lane([f],[west,z],[x+2.1,z]);
    lane([f],[west,front],[x,front],[x,z+1.4]);break;
  }
 }
 return paths;
}
export function fixtureClear(f,paved,obstacles,edge=25){
 return Math.abs(f.x)+f.r+.5<edge&&Math.abs(f.z)+f.r+.5<edge&&!overlapsPavement(paved,f.x,f.z,f.r+.25)&&!blocked(f.x,f.z,obstacles,f.r+.3);
}

// Points exist only if their corresponding scenery actually passed placement.
export function outdoorWorkPoints(role,placed){
 const spec=role==="Chef"?{fixture:"recipeWell",id:"estate-water",label:"Recipe water well",kind:"wash",facility:"well",action:"GatherKitchenWater",offset:1.8}:role==="Craftsman"?{fixture:"timberShelter",id:"estate-timber",label:"Timber yard",kind:"stock",facility:"workshop",action:"GatherWood",offset:2.2}:null;
 if(!spec)return [];
 return placed.filter(p=>p.kind===spec.fixture).map(p=>({...spec,x:p.x,z:p.z+spec.offset,yaw:Math.PI,outside:true}));
}
export function outdoorWorkCommand(point,role){
 if(!point||!((role==="Chef"&&point.id==="estate-water"&&point.action==="GatherKitchenWater")||(role==="Craftsman"&&point.id==="estate-timber"&&point.action==="GatherWood")))return null;
 return {action:point.action,args:[]};
}

const productionSpecs=Object.freeze([
 {role:"Chef",fixture:"teaShelter",id:"estate-drinks",label:"Drinks pavilion",kind:"brew",facility:"well",productionStation:"drink"},
 {role:"Craftsman",fixture:"timberShelter",id:"workshop-saw",label:"Outdoor sawmill",kind:"saw",facility:"workshop",productionStation:"saw",item:"plank",dx:2.1,dz:0,yaw:-Math.PI/2},
 {role:"Craftsman",fixture:"forgeShelter",id:"workshop-forge",label:"Outdoor forge",kind:"forge",facility:"workshop",productionStation:"forge",item:"ironIngot"}
]);
export function outdoorProductionPoints(role,placed){
 return productionSpecs.filter(s=>s.role===role).flatMap(s=>placed.filter(p=>p.kind===s.fixture).map(p=>({...s,x:p.x+(s.dx??0),z:p.z+(s.dz??2.2),yaw:s.yaw??Math.PI,outside:true})));
}
// Only recipes assigned to a successfully placed outdoor station move outside.
export function estateRecipeAt(item,recipe,point,available=[]){
 const assigned=available.find(p=>p.productionStation===recipe?.station&&(!p.item||p.item===item));
 return point?!!assigned&&assigned.id===point.id:!assigned;
}

// Compact map labels follow placed, usable points rather than speculative scenery.
export function outdoorMapMarkers(points){
 const labels={"estate-water":["Well",0x648c9b],"estate-drinks":["Drinks",0xb3845d],"estate-timber":["Timber",0x8c744e],"workshop-saw":["Sawmill",0x8c744e],"workshop-forge":["Forge",0x9c6550],"estate-pantry":["Pantry",0xb3845d],"workshop-storage":["Storage",0x8c744e],"workshop-pickup":["Pickup",0x677e88]};
 return points.flatMap(p=>{const item=labels[p.id];return item&&Number.isFinite(p.x)&&Number.isFinite(p.z)?[{id:p.id,name:p.label,label:item[0],x:p.x,z:p.z,color:"#"+item[1].toString(16).padStart(6,"0")}]:[];});
}

export function outdoorServicePoints(role,placed){
 const specs=role==="Chef"?[{fixture:"pantryShelter",id:"estate-pantry",label:"Outdoor pantry",facility:"well",productionStation:"storage",kind:"stock",tab:"stock"}]:role==="Craftsman"?[{fixture:"warehouseShelter",id:"workshop-storage",label:"Material warehouse",facility:"workshop",productionStation:"storage",kind:"stock",tab:"stock"},{fixture:"displayShelter",id:"workshop-pickup",label:"Craft pickup",facility:"workshop",productionStation:"pickup",kind:"collect",tab:"craft"}]:[];
 return specs.flatMap(s=>placed.filter(f=>f.kind===s.fixture).map(f=>({...s,x:f.x,z:f.z+2.2,yaw:Math.PI,outside:true})));
}
export function gardenSeatPoints(role,placed){
 if(role!=="Chef")return [];
 return placed.filter(f=>f.kind==="gardenTable").flatMap(f=>[-1,1].map(side=>({id:"garden-"+f.x+"-"+f.z+"-"+side,label:"Garden chair",kind:"sit",facility:"well",garden:true,outside:true,x:f.x+side*2.05,z:f.z,seatX:f.x+side*1.12,seatZ:f.z,seatY:.58,yaw:-side*Math.PI/2})));
}

// Reserve clear approach zones for decorative vegetation without adding
// invisible collision walls or counting them as plants.
export function outdoorApproachClear(x,z,radius,points){
 return points.every(p=>Math.hypot(x-p.x,z-p.z)>=radius+1.1);
}
export function usableOutdoorPoints(role,placed,obstacles){
 const free=p=>!blocked(p.x,p.z,obstacles,.44);
 const production=outdoorProductionPoints(role,placed).filter(free);
 return {production,points:[...outdoorWorkPoints(role,placed),...production,...outdoorServicePoints(role,placed),...gardenSeatPoints(role,placed)].filter(free)};
}
