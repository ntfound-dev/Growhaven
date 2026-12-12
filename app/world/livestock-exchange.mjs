import {buildLivestockRoofTiles,buildLivestockFacade,buildLivestockForecourt} from "./livestock-details.mjs?rev=livestock-detail2";
import {markNightEmitter} from "./night-lighting.mjs";
import {buildLivestockDisplays,livestockFootprint} from "./livestock-display.mjs?rev=livestock-detail2";
// South-facing trading shed. Local +Z is its public frontage.
export function buildLivestockExchange({T,g,station,scale=2.4,box,mesh,roof,obstacles,makeSign,makeCounterSign}){
 const wood=0x79573b,trim=0xb88c5c,stone=0xb6a58a,cream=0xe4d3ae,red=0x995f46;
 g.rotation.y=station.yaw;
 box(g,0,.14,0,5.75,.26,4.12,stone);
 box(g,0,1.40,-1.85,5.5,2.52,.20,cream);
 for(const a of [-2.65,2.65]){
  box(g,a,.79,0,.18,1.32,3.8,wood);
  for(const b of [-1.80,1.80])box(g,a,1.52,b,.24,2.8,.25,wood);
  for(const b of [-1.15,0,1.15])box(g,a,.86,b,.22,1.46,.12,trim);
 }
 box(g,0,2.78,0,5.8,.20,4.05,wood);roof(g,6.25,4.55,2.88,red);const tiles=buildLivestockRoofTiles(T,g);
 box(g,0,.67,1.45,5.12,1.05,.65,wood);box(g,0,1.25,1.45,5.40,.14,.86,trim);
 for(const a of [-1.68,0,1.68]){box(g,a,.68,1.80,1.48,.68,.06,trim);box(g,a,.68,1.84,1.25,.47,.05,0x926b43);}
 // Feed sacks, ledger, a small hay bale and an empty delivery crate inside the shed.
 for(const a of [-1.75,-1.22]){const sack=mesh(g,new T.IcosahedronGeometry(.28,1),0xd5b77c,a,1.53,1.44);sack.scale.set(.83,1.20,.78);}
 box(g,.15,1.36,1.45,.54,.055,.34,0xf3e4c0);
 box(g,1.75,1.40,1.46,.68,.20,.55,wood);
 for(const a of [-1,1])box(g,1.75+a*.29,1.56,1.46,.08,.22,.55,trim);
 for(const a of [-2.35,2.35]){
  box(g,a,2.34,1.90,.23,.38,.19,wood);
  markNightEmitter(box(g,a,2.34,2.03,.15,.27,.08,0xe8c280),"porch");
 }
 for(let i=0;i<5;i++)box(g,-1.45+i*.22,.53,-1.28,.20,.68,.57,0xc8a358);
 buildLivestockFacade({T,g,box,mesh,makeSign});
 buildLivestockForecourt({T,g,box,mesh,obstacles,station,scale,footprint:livestockFootprint});
 for(const [a,label] of [[-1.68,"Animals"],[0,"Player Market"],[1.68,"Ranch & Land"]]){const sign=new T.Group();sign.position.x=a;g.add(sign);makeCounterSign?.(sign,label);}
 const display=buildLivestockDisplays({T,g,station,scale,box,mesh,obstacles});
 // The public frontage and collision use the same station orientation.
 obstacles.push(livestockFootprint(station,scale,0,0,5.75,4.12));
 return {...display,roofTiles:tiles.count};
}
