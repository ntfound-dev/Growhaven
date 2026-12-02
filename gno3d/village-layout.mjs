// Scene positions and interaction radii share the same data. No economic state here.
export const VILLAGE_PORTAL=Object.freeze({x:0,z:13.4});
export const STATIONS=Object.freeze([
 {id:"market",name:"Market",x:-6,z:-4,color:0x9a6140,action:"trade-section"},
 {id:"quests",name:"Quest Board",x:0,z:-7,color:0xb58a4d,action:"orders-section"},
 {id:"ranks",name:"Leaderboard",x:6,z:-4,color:0x527e70,action:"ranks-section"},
 {id:"well",name:"Rest & refreshments",x:-6,z:5,color:0x688ba2,action:"needs-section"},
 {id:"assets",name:"Livestock exchange",x:6,z:5,color:0xa66e53,action:"assets-section"},
 {id:"farm",name:"Your private farm",x:0,z:9,color:0x557647,action:null}
].map(Object.freeze));
export function nearPortal(x,z){return Math.hypot(x-VILLAGE_PORTAL.x,z-VILLAGE_PORTAL.z)<=2.1;}
export function nearestStation(x,z,radius=2.5){
 let best=null,d=radius;
 for(const s of STATIONS){const n=Math.hypot(x-s.x,z-s.z);if(n<=d){d=n;best=s;}}
 return best;
}
export function villageDestination(id){
 const s=STATIONS.find(x=>x.id===id);if(!s)throw Error("Unknown village station");
 return s.action?"./world-play.html#"+s.action:"./play.html?mode=world";
}
