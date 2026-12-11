import {chefRecipes} from "../../chain/production-v012-catalog.mjs";

export function renderChefPantry({tab,inv,heading,line,tile,button,isAtRoom,room,submit,locked,choices,showChoice,section}){

  heading(tab==="food"?"Meals from your pantry":"Drinks from your pantry");
  const names=Object.keys(chefRecipes).filter(k=>(chefRecipes[k].station==="drink")===(tab==="drinks")&&(inv[k]??0)>0);
  if(!names.length)line("Nothing prepared yet. Cook a meal or drink from the recipe book.");
  for(const item of names)tile(item,(inv[item]??0)+" available",button(tab==="food"?"Eat":"Drink",()=>{if(isAtRoom(room))submit({action:"EatFood",args:[item]});},locked));
  const recovery=tab==="food"?"basicMeal":"water",fallback=button(tab==="food"?"Eat basic meal":"Drink water",()=>{if(isAtRoom(room))submit({action:"Recover",args:[recovery]});},locked);if(!choices.length)fallback.classList.add("estate-primary");showChoice();section.append(fallback);return;
}
