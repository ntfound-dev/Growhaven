import {chefRecipes,craftsmanRecipes} from "../chain/production-v012-catalog.mjs";
import {farmerToolArt} from "./farmer-tool-art.mjs";
// Original faceted SVG item art. Same warm, low-poly palette as the game scene.
// No remote image service or emoji/font dependency.
const p=(points,fill)=>'<polygon points="'+points+'" fill="'+fill+'"/>';
const e=(cx,cy,rx,ry,fill)=>'<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'"/>';
const r=(x,y,w,h,fill,rx=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'"/>';
const leaf=(x,y,angle=0,color="#81a34d")=>'<g transform="translate('+x+' '+y+') rotate('+angle+')">'+p("0,0 -5,-13 4,-23 15,-15 11,-5",color)+p("0,0 4,-23 7,-9","#b0c56d")+'</g>';
const fruit=(x,y,a,b,c)=>'<g transform="translate('+x+' '+y+')">'+p("-15,-7 -9,-16 7,-17 16,-9 17,6 8,15 -7,15 -16,5",a)+p("-9,-16 7,-17 16,-9 3,-5 -15,-7",b)+p("3,-5 16,-9 17,6 8,15 0,9",c)+p("-5,-16 -9,-24 1,-22 6,-17","#51743c")+p("-3,-16 9,-23 14,-16 4,-13","#73934b")+'</g>';
const greens=(x,y)=>'<g transform="translate('+x+' '+y+')">'+p("-19,4 -19,-8 -8,-19 7,-20 19,-8 20,7 9,17 -8,16","#729748")+p("-19,-8 -7,-15 -4,4 -8,16 -19,4","#91b45b")+p("-4,4 -1,-20 10,-10 18,1 9,17","#a9c66c")+p("-7,16 -4,4 10,0 20,7 9,17","#507b39")+'</g>';
const grain=(x,y,angle)=>'<g transform="translate('+x+' '+y+') rotate('+angle+')"><path d="M0 24V-14" stroke="#8c8c44" stroke-width="2.6" stroke-linecap="round"/>'+p("0,7 -9,-1 -8,-9 0,-4","#c69b42")+p("0,1 9,-7 7,-14 0,-9","#e1bd62")+p("0,-4 -8,-12 -5,-19 0,-13","#e4bc60")+p("0,-10 7,-18 3,-24 0,-19","#f1d17e")+'</g>';
const corn='<g transform="translate(48 42) rotate(20)">'+p("-12,-21 3,-27 14,-18 16,10 5,26 -9,21 -15,4","#e7b43c")+p("-12,-21 3,-27 6,16 -9,21","#f5d56a")+p("6,-23 14,-18 16,10 5,26 6,16","#be852a")+'<path d="M-7 -15L11 -17M-8 -7L12 -9M-8 1L12 -1M-7 9L11 7M-5 -22L-3 17M3 -24L5 16" stroke="#b98b32" stroke-width="1.2" opacity=".75"/>'+p("-9,24 -22,6 -21,-13 -4,4 5,26","#608747")+p("5,26 17,4 20,-12 18,19","#89a752")+'</g>';
const carrot='<g transform="translate(47 43) rotate(32)">'+p("-12,-13 12,-13 8,4 0,29 -9,6","#db8237")+p("-12,-13 0,-16 3,14 0,29 -9,6","#efaa4b")+p("0,-13 12,-13 8,4 0,29 3,14","#bc6231")+'<path d="M-10 -4L-3 -2M3 4L9 2M-5 11L0 13" stroke="#b96a32" stroke-width="2"/>'+leaf(0,-13,-25,"#608f49")+leaf(2,-13,38,"#88aa54")+'</g>';
const pumpkin='<g transform="translate(48 48)">'+e(-12,0,15,19,"#c97a2d")+e(12,0,15,19,"#d58b34")+e(0,0,17,21,"#e7a346")+e(-4,-2,9,18,"#f2b75a")+p("-3,-20 -5,-29 2,-32 7,-24 4,-19","#708347")+'</g>';
const egg=(x,y,a)=>'<g transform="translate('+x+' '+y+') rotate('+a+')">'+p("-13,-5 -9,-16 0,-23 9,-16 14,-2 11,11 0,17 -11,11","#f1deb4")+p("0,-23 9,-16 14,-2 11,11 0,17 3,1","#d6bb8f")+p("-13,-5 -9,-16 0,-23 3,1 -7,8","#fff0cd")+'</g>';
const bottle='<g transform="translate(48 44)">'+p("-10,-24 10,-24 11,-15 18,-6 18,26 8,31 -11,31 -18,26 -18,-6 -10,-15","#e7e9d1")+p("8,-24 10,-24 11,-15 18,-6 18,26 8,31 5,-7","#bfc9b4")+r(-17,-3,34,20,"#7d9eac",2)+r(-13,1,18,11,"#ece4cc")+r(-11,-28,22,7,"#b78e53",2)+p("-17,19 17,19 17,26 8,31 -11,31 -18,26","#f7f0d9")+'</g>';
const sack=(color="#c7a875",mark="")=>'<g>'+p("29,21 36,11 60,11 67,21 61,28 70,39 73,68 63,77 33,77 23,68 26,39 35,28",color)+p("29,21 36,11 60,11 67,21 61,28 35,28","#e0c494")+p("26,39 35,28 36,65 33,77 23,68","#a58756")+p("61,28 70,39 73,68 63,77 61,60","#ae905e")+r(34,24,28,5,"#887149")+r(35,40,26,23,"#f3e5bc",3)+mark+'</g>';
const seedColors={seed:"#c9a34d",cornSeed:"#d9af44",vegetableSeed:"#7f9c52",tomatoSeed:"#b85b46",cabbageSeed:"#87a95e",carrotSeed:"#e49a43",lettuceSeed:"#9cb969",bellPepperSeed:"#648c48",pumpkinSeed:"#d58c3c",herbalSeed:"#709b56",coffeeSeed:"#976943",grassSeed:"#80a348",flowerSeed:"#ba8cbd",fiberSeed:"#d2c6aa"};
const produce={
 // Coin uses the same single-stroke symbol as the journal, in the game's warm gold palette.
 coins:'<circle cx="48" cy="43" r="32" fill="#a7782d"/><circle cx="46" cy="41" r="30" fill="#dfb653" stroke="#f3d68b" stroke-width="3"/><circle cx="46" cy="41" r="23" fill="#edcb72" stroke="#bd903d" stroke-width="2.5"/><path d="M46 25v32" stroke="#9e702e" stroke-width="6" stroke-linecap="round"/><path d="M27 24l6-5" stroke="#fff0b5" stroke-width="3" stroke-linecap="round"/>',
 wheat:grain(32,45,-24)+grain(48,39,0)+grain(63,45,24),
 corn,vegetables:greens(38,47)+greens(59,43),
 tomato:fruit(34,50,"#c65c42","#e98a60","#9d4537")+fruit(61,42,"#d46d4e","#e99a70","#b1523f"),
 cabbage:greens(48,45),lettuce:greens(37,48)+greens(57,39),
 carrot,pumpkin,bellPepper:fruit(48,47,"#66974a","#96b966","#46733c"),
 eggs:egg(35,47,-20)+egg(58,43,15),milk:bottle,
 fertilizer:sack("#b7a580",leaf(43,57,-24,"#6c944f")+leaf(47,56,34,"#8aaf5f")),
 wood:'<g transform="translate(48 48) rotate(-25)">'+r(-27,-11,52,22,"#96623e",5)+p("-24,-11 21,-11 28,-5 28,7 20,11 20,-9","#704a32")+e(-25,0,7,11,"#d8ae70")+e(-25,0,3,5,"#a6794b")+r(-19,-19,50,15,"#bc8952",4)+e(-18,-12,6,8,"#e3bb7e")+'</g>',
 bread:'<g transform="translate(48 48) rotate(-18)">'+p("-29,3 -24,-12 -12,-20 14,-20 27,-9 30,8 18,19 -18,19","#bd7e38")+p("-29,3 -24,-12 -12,-20 14,-20 27,-9 18,7 -20,9","#e0ac5f")+'<path d="M-17 -13l7 9M-3 -17l7 10M11 -15l7 9" stroke="#f6dba0" stroke-width="4" stroke-linecap="round"/></g>',
 breakfast:e(48,51,31,19,"#9eb3a0")+e(48,46,30,18,"#e5e9d3")+e(39,44,15,10,"#f9ecd1")+e(39,44,6,6,"#dcb44e")+r(51,37,15,15,"#bd8251"),
 soup:e(48,49,29,15,"#879785")+p("19,46 25,65 39,73 58,73 72,65 77,46","#b8814d")+e(48,45,28,13,"#f0d1a1")+e(48,45,22,9,"#c99747")+e(39,44,3,2,"#829649")+e(56,47,3,2,"#c96b43"),
 tool:'<g transform="translate(48 45) rotate(36)">'+r(-4,-5,8,37,"#a87a4b",2)+p("-23,-19 15,-19 23,-12 20,-5 -22,-5 -28,-10","#809794")+p("-23,-19 15,-19 23,-12 -20,-12","#b5c8bf")+'</g>',
 parts:'<g transform="translate(48 46)">'+p("-22,-15 -4,-25 14,-18 25,-1 17,17 -3,24 -24,11","#80938b")+p("-22,-15 -4,-25 14,-18 25,-1 4,4","#b0bfb0")+e(0,0,9,9,"#e9dfbf")+p("-24,11 -3,24 17,17 25,-1 4,4","#63796d")+'</g>',
 fence:r(19,24,9,50,"#a77e4d")+r(44,20,9,55,"#bb9360")+r(69,24,9,50,"#a77e4d")+r(16,35,65,8,"#d1ae7b")+r(16,53,65,8,"#c39a65"),
 furniture:p("27,27 64,18 72,45 36,55 27,47","#a87a4c")+p("27,27 64,18 72,45 36,55","#d1a46b")+r(32,48,7,24,"#946b45")+r(65,43,7,24,"#946b45")+r(46,53,7,21,"#b18452")
};
const cache=new Map();
export function marketArt(item){
 if(cache.has(item))return cache.get(item);
 const mark=seedColors[item];
 const nft=farmerToolArt(item);if(nft){cache.set(item,nft);return nft;}
 const fallback=Object.hasOwn(chefRecipes,item)?(chefRecipes[item].station==="drink"?"milk":"breakfast"):Object.hasOwn(craftsmanRecipes,item)?(craftsmanRecipes[item].nft?"tool":"parts"):({water:"milk",herbal:"vegetables",coffee:"seed",flower:"vegetables",grass:"vegetables",fiber:"wood",straw:"wheat",pesticide:"fertilizer",cropMedicine:"fertilizer",stone:"parts",ironOre:"parts",leather:"parts",honey:"milk",beeswax:"parts",manure:"fertilizer",syrup:"milk",animalMedicine:"fertilizer",beeMedicine:"fertilizer"})[item];
 const body=mark?sack("#c6a775",e(47,51,6,9,mark)+e(55,56,4,6,mark)+leaf(47,52,30,"#6f924d")):produce[item]??produce[fallback]??(item==="coffee"?produce.wheat:undefined);
 if(!body)throw Error("Unknown market artwork");
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 88"><ellipse cx="48" cy="76" rx="30" ry="6" fill="#776a49" opacity=".15"/>'+body+'</svg>';
 const uri="data:image/svg+xml,"+encodeURIComponent(svg);cache.set(item,uri);return uri;
}
export function marketCategory(item){return seedColors[item]?"seeds":["wheat","corn","vegetables","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin","eggs","milk"].includes(item)?"produce":"supplies";}
