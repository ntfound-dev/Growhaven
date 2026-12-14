const freeze = value => Object.freeze(value);
const recipeStations = freeze({
 oven: freeze({id:"oven",title:"Oven",kind:"recipe",station:"oven"}),
 prep: freeze({id:"prep",title:"Prep table",kind:"recipe",station:"prep"}),
 coffee: freeze({id:"coffee",title:"Coffee machine",kind:"recipe",station:"drink"}),
 "estate-drinks": freeze({id:"estate-drinks",title:"Drinks pavilion",kind:"recipe",station:"drink",outdoor:true})
});
const fixedStations = freeze({
 sink: freeze({id:"sink",title:"Sink",kind:"water"}),
 counter: freeze({id:"counter",title:"Service counter",kind:"service"}),
 fridge: freeze({id:"fridge",title:"Refrigerator",kind:"pantry"}),
 "estate-pantry": freeze({id:"estate-pantry",title:"Outdoor pantry",kind:"pantry",outdoor:true}),
 crate: freeze({id:"crate",title:"Storage crates",kind:"storage"})
});
export function chefWorkstation(id){
 if(typeof id!=="string")return null;
 const stove=/^stove([0-2])$/.exec(id);
 if(stove){const slot=Number(stove[1]);return freeze({id,title:"Stove "+(slot+1),kind:"recipe",station:"stove",slot});}
 if(Object.hasOwn(recipeStations,id))return recipeStations[id];
 if(Object.hasOwn(fixedStations,id))return fixedStations[id];
 const shelf=/^shelf([0-3])$/.exec(id);
 if(shelf)return freeze({id,title:"Storage shelf "+(Number(shelf[1])+1),kind:"storage"});
 if(/^(?:dining|terrace)\d+-(?:-1|1)$/.test(id))return freeze({id,title:id.startsWith("terrace")?"Terrace dining":"Dining table",kind:"dining"});
 return null;
}
export function chefRecipeStationLabel(station){
 return ({stove:"Stove",oven:"Oven",prep:"Prep table",drink:"Coffee machine"})[station]??"another appliance";
}
