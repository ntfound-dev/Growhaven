const freeze = value => Object.freeze(value);
const recipeStations = freeze({
 oven: freeze({id:"oven",title:"Oven",kind:"recipe",station:"oven"}),
 prep: freeze({id:"prep",title:"Prep Table",kind:"recipe",station:"prep"}),
 coffee: freeze({id:"coffee",title:"Drinks Counter",kind:"recipe",station:"drink"})
});
const fixedStations = freeze({
 sink: freeze({id:"sink",title:"Sink",kind:"water"}),
 "estate-water": freeze({id:"estate-water",title:"Recipe water well",kind:"water",outdoor:true}),
 counter: freeze({id:"counter",title:"Café",kind:"service"}),
 fridge: freeze({id:"fridge",title:"Pantry",kind:"pantry"}),
 "estate-pantry": freeze({id:"estate-pantry",title:"Pantry",kind:"pantry",outdoor:true}),
 crate: freeze({id:"crate",title:"Pantry crates",kind:"storage"})
});
export function chefWorkstation(id) {
 if (typeof id !== "string") return null;
 const stove=/^stove([0-2])$/.exec(id);
 if(stove){const slot=Number(stove[1]);return freeze({id,title:"Stove "+(slot+1),kind:"recipe",station:"stove",slot});}
 if(Object.hasOwn(recipeStations,id))return recipeStations[id];
 if(Object.hasOwn(fixedStations,id))return fixedStations[id];
 const shelf=/^shelf([0-3])$/.exec(id);
 if(shelf)return freeze({id,title:"Pantry shelf "+(Number(shelf[1])+1),kind:"storage"});
 if(id.startsWith("garden-"))return freeze({id,title:"Garden Dining",kind:"dining",outdoor:true});
 if(/^(?:dining|terrace)\d+-(?:-1|1)$/.test(id)){const outdoor=id.startsWith("terrace");return freeze({id,title:outdoor?"Terrace dining":"Dining table",kind:"dining",outdoor});}
 return null;
}
export function chefRecipeStationLabel(station) {
 return ({stove:"Stove",oven:"Oven",prep:"Prep Table",drink:"Drinks Counter"})[station] ?? "another appliance";
}
