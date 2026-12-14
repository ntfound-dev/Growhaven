import test from "node:test";
import assert from "node:assert/strict";
import {estateLandscape,outdoorProductionPoints,estateRecipeAt,fixtureClear} from "../../../../app/world/estate-landscape.mjs";
import {professionScene} from "../../../../app/world/profession-estates.mjs";
import {chefRecipes,craftsmanRecipes} from "../../../../app/chain/production-v012-catalog.mjs";
test("Chef drinks use the indoor Drinks Counter; Craftsman outdoor production remains placed-only",()=>{
 const chefPoints=outdoorProductionPoints("Chef",estateLandscape("Chef").filter(p=>fixtureClear(p,professionScene(true,true,"chef").roads,[])));
 assert.equal(chefPoints.length,0);
 for(const item of ["coffeeDrink","herbalTea"]){
  const recipe=chefRecipes[item];
  assert.equal(recipe.station,"drink");
  assert.equal(estateRecipeAt(item,recipe,null,chefPoints),true);
  assert.equal(chefPoints.filter(p=>estateRecipeAt(item,recipe,p,chefPoints)).length,0);
 }
 const scene=professionScene(true,true,"craftsman"),points=outdoorProductionPoints("Craftsman",estateLandscape("Craftsman").filter(p=>fixtureClear(p,scene.roads,[])));
 assert.equal(points.length,2);
 for(const item of ["plank","ironIngot"]){const recipe=craftsmanRecipes[item];assert.equal(estateRecipeAt(item,recipe,null,points),false);assert.equal(points.filter(p=>estateRecipeAt(item,recipe,p,points)).length,1);assert.equal(estateRecipeAt(item,recipe,null,[]),true);}
 assert.deepEqual(outdoorProductionPoints("Chef",[]),[]);
 assert.deepEqual(outdoorProductionPoints("Craftsman",[]),[]);
});

import {workshopRecipeAt,workshopStockGroup,workshopJobHere} from "../../../../app/professions/craftsman/workshop-workstations.mjs";
test("workshop fixtures expose actual recipe responsibilities and unrelated jobs stay separate",()=>{
 const c=craftsmanRecipes;
 assert.equal(workshopRecipeAt("yard-saw","plank",c.plank,null),true);
 assert.equal(workshopRecipeAt("yard-fence","fence",c.fence,null),true);
 assert.equal(workshopRecipeAt("yard-fence","plank",c.plank,null),false);
 assert.equal(workshopRecipeAt("tools","parts",c.parts,null),false);
 assert.equal(workshopJobHere("tools",{ready:10,item:"parts"},c,null,[]),false);
 assert.equal(workshopJobHere("parts",{ready:10,item:"parts"},c,null,[]),true);
 assert.equal(workshopStockGroup("materials",null),"Materials & components");
 assert.equal(workshopStockGroup("storage",null),"Finished goods");
 assert.equal(workshopStockGroup("storage",{label:"Material warehouse"}),"Materials & components");
});

import {canGatherTimber} from "../../../../app/professions/craftsman/workshop-workstations.mjs";
test("timber trip reserves room for both wood units",()=>{assert.equal(canGatherTimber({used:19,capacity:20}),false);assert.equal(canGatherTimber({used:18,capacity:20}),true);assert.equal(canGatherTimber(null),false);});
