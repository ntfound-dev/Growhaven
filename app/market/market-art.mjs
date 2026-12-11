import {chefRecipes,craftsmanRecipes} from "../chain/production-v012-catalog.mjs";
import {farmerToolArt} from "../professions/farmer/farmer-tool-art.mjs";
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
// Product-specific silhouettes and ingredients, using the existing vector
// primitives and warm palette. No external art or extra texture requests.
const bowl=(fill,toppings)=>e(48,49,31,19,"#8d9e91")+p("17,47 25,67 38,74 59,74 72,66 79,47","#b78d66")+e(48,45,29,14,"#eee0be")+e(48,45,25,10,fill)+toppings;
const plate=food=>e(48,50,34,22,"#a4b4a3")+e(48,47,30,19,"#f0e5cc")+food;
const drink=(fill,foam,mark="")=>p("30,22 66,22 61,72 35,72","#c6d7d2")+p("34,30 62,30 58,67 38,67",fill)+e(48,30,14,4,foam)+r(35,31,3,26,"#ffffff",1)+mark;
const chunks=(color,coords)=>coords.map(([x,y])=>r(x,y,6,4,color,1)).join("");
const artExtras={
 hay:grain(35,48,-28)+grain(49,43,0)+grain(63,48,28)+r(29,59,39,7,"#ad8052"),
 poultryFeed:sack("#c6aa75",e(42,49,4,5,"#d9a63d")+e(53,55,5,4,"#e6c16a")+e(54,45,3,4,"#bd8b41")),
 cattleFeed:sack("#a5af73",leaf(45,60,-25,"#71894a")+leaf(52,60,35,"#879c56")),
 sugarSyrup:r(32,28,32,43,"#d5a655",7)+r(36,20,24,10,"#967b5b",2)+r(37,42,22,17,"#f4e7c8",3)+e(48,50,5,6,"#c99542"),
 honey:r(27,31,42,38,"#c78a31",9)+r(28,25,40,9,"#9f7548",2)+r(31,43,34,15,"#f6df9a",3)+e(48,50,5,6,"#d9a44b"),
 beeswax:p("26,37 39,23 65,27 76,45 63,65 33,64","#d9a34c")+p("26,37 39,23 65,27 76,45 43,49","#f0cc70")+p("43,49 76,45 63,65 33,64","#b98232"),
 henManure:sack("#b7a083",e(41,54,5,4,"#856b50")+e(52,48,6,4,"#8f7655")),
 cowManure:sack("#a88c6d",e(46,51,10,6,"#735a40")+e(52,46,5,4,"#896e4e")),
 animalMedicine:r(34,25,28,45,"#b1c5b4",6)+r(37,18,22,9,"#657f70")+r(36,41,24,19,"#f7e9d4")+r(45,44,6,13,"#a75948")+r(41,48,14,5,"#a75948"),
 herbal:leaf(45,62,-30,"#608e4d")+leaf(48,63,0,"#91ac5d")+leaf(51,62,31,"#739755"),
 coffee:fruit(36,46,"#9f483b","#d77555","#773c36")+fruit(59,48,"#b15a42","#de8b69","#834333"),
 grass:leaf(45,67,-30,"#78a34d")+leaf(48,67,0,"#8bae52")+leaf(51,67,30,"#5f8841"),
 flower:r(46,45,4,29,"#6d964c")+leaf(48,68,38,"#7e9d52")+[0,1,2,3,4].map(i=>e(48+Math.cos(i*1.256)*12,36+Math.sin(i*1.256)*12,9,9,"#c48eb8")).join("")+e(48,36,7,7,"#dfbc60"),
 fiber:r(46,40,4,32,"#9a8858")+leaf(48,67,-32)+e(39,37,12,12,"#eee4cf")+e(57,35,12,12,"#e4d9be")+e(48,27,11,12,"#f4ead7"),
 pancake:plate(e(48,51,22,11,"#b37b3d")+e(48,44,22,10,"#e4b767")+e(48,39,20,8,"#f0c984")+r(43,33,10,5,"#f6df90")),
 omelette:plate(e(48,49,24,12,"#edc263")+p("26,45 38,35 65,36 71,48 57,53 30,51","#f5d984")+chunks("#70984e",[[39,43],[53,46],[61,39]])),
 tomatoSoup:bowl("#c65f43",chunks("#f4d5a5",[[34,43],[52,46],[45,39]])+leaf(48,48,75,"#6b9449")),
 cabbageRolls:plate(r(29,39,17,29,"#a5bd6a",7)+r(50,34,17,29,"#87a752",7)+r(32,49,13,3,"#cad68a")+r(52,44,13,3,"#c9d389")),
 carrotSoup:bowl("#df923b",chunks("#f5bd72",[[33,42],[50,45],[58,39]])+leaf(48,49,70,"#6b9449")),
 gardenSalad:plate(greens(39,46)+greens(58,45)+e(41,41,6,5,"#d96b4f")+e(57,53,7,5,"#d96b4f")+chunks("#e9a64e",[[44,50],[61,41]])),
 stuffedPepper:plate(fruit(37,50,"#ad5440","#db8060","#964634")+fruit(61,47,"#819946","#aac05d","#63813e")+e(37,38,8,5,"#e8bf75")+e(61,35,8,5,"#e6bc72")),
 pumpkinPie:plate(p("23,57 67,32 76,63 35,70","#b17c43")+p("23,49 67,25 76,55 35,62","#df9b4d")+p("23,49 35,62 76,55 67,25","#efb76a")+e(60,43,8,5,"#f7e8ca")),
 cornSoup:bowl("#e4b84f",chunks("#fae1a0",[[33,40],[40,46],[52,39],[57,47]])),
 pizza:plate(e(48,47,27,20,"#b78347")+e(48,45,24,17,"#efc77c")+e(36,40,6,5,"#bf5a43")+e(57,39,6,5,"#bf5a43")+e(51,52,6,5,"#bf5a43")+chunks("#74964c",[[29,47],[60,48],[44,38]])),
 sandwich:plate(p("24,45 68,35 74,55 30,66","#cda263")+p("24,40 66,30 73,49 31,60","#72974c")+p("24,32 65,22 74,41 30,52","#edca83")+p("30,52 74,41 73,48 31,59","#bb7f46")),
 mineralWater:drink("#92c7d6","#c8e6e6",e(52,53,2,3,"#d8edf0")),
 freshMilk:drink("#f3e9d0","#fff4df"),
 carrotJuice:drink("#e69a4b","#efbd75"),
 tomatoJuice:drink("#c86a50","#e89a7d"),
 vegetableSmoothie:drink("#8ba65d","#b5ca83"),
 pumpkinMilkshake:drink("#dfa878","#f3d4a0"),
 cornMilk:drink("#e8ce85","#f4e6b6"),
 herbalTea:drink("#b4b96e","#dfdcad",leaf(49,50,55,"#6f954e")),
 coffeeDrink:drink("#936447","#ddbd90"),
 honeyDrink:drink("#cf9a49","#edc76f"),
 plank:r(21,27,56,16,"#c89a62",2)+r(19,47,58,16,"#a77948",2),
 ironIngot:p("21,43 31,28 66,28 77,43 68,61 28,61","#87999a")+p("21,43 31,28 66,28 77,43 34,48","#bdc9c4"),
 cloth:p("21,32 69,26 77,59 30,67","#b8b28e")+p("21,32 69,26 62,48 30,67","#e6dac0"),
 leatherStrap:r(25,37,46,19,"#986b49",5)+r(27,41,39,4,"#c18d59")+r(63,34,12,25,"#b1aaa0",3),
 henTrough:r(19,38,58,27,"#b38c5e")+r(24,40,48,10,"#d8ba77")+r(24,59,5,11,"#805f40")+r(67,59,5,11,"#805f40"),
 cowTrough:r(17,32,62,34,"#8c9e9b")+r(22,36,52,13,"#6b919a")+r(22,64,7,8,"#6a7773")+r(67,64,7,8,"#6a7773"),
 cafeTable:e(48,36,28,13,"#ba8c5e")+r(44,43,8,27,"#926c4a")+e(48,71,17,5,"#9d784e"),
};
const cache=new Map();
export function marketArt(item){
 if(cache.has(item))return cache.get(item);
 const mark=seedColors[item];
 const nft=farmerToolArt(item);if(nft){cache.set(item,nft);return nft;}
 const fallback=Object.hasOwn(chefRecipes,item)?(chefRecipes[item].station==="drink"?"milk":"breakfast"):Object.hasOwn(craftsmanRecipes,item)?(craftsmanRecipes[item].nft?"tool":"parts"):({water:"milk",herbal:"vegetables",coffee:"seed",flower:"vegetables",grass:"vegetables",fiber:"wood",straw:"wheat",pesticide:"fertilizer",cropMedicine:"fertilizer",stone:"parts",ironOre:"parts",leather:"parts",honey:"milk",beeswax:"parts",manure:"fertilizer",syrup:"milk",animalMedicine:"fertilizer",beeMedicine:"fertilizer"})[item];
 const body=mark?sack("#c6a775",e(47,51,6,9,mark)+e(55,56,4,6,mark)+leaf(47,52,30,"#6f924d")):produce[item]??artExtras[item]??produce[fallback]??(item==="coffee"?produce.wheat:undefined);
 if(!body)throw Error("Unknown market artwork");
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 88"><ellipse cx="48" cy="76" rx="30" ry="6" fill="#776a49" opacity=".15"/>'+body+'</svg>';
 const uri="data:image/svg+xml,"+encodeURIComponent(svg);cache.set(item,uri);return uri;
}
export function marketCategory(item){return seedColors[item]?"seeds":["wheat","corn","vegetables","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin","eggs","milk"].includes(item)?"produce":"supplies";}
