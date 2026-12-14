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
