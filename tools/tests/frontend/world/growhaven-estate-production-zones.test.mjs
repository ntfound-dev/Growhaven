import test from "node:test";
import assert from "node:assert/strict";
import {estateLandscape,outdoorProductionPoints,estateRecipeAt,fixtureClear} from "../../../../app/world/estate-landscape.mjs";
import {professionScene} from "../../../../app/world/profession-estates.mjs";
import {chefRecipes,craftsmanRecipes} from "../../../../app/chain/production-v012-catalog.mjs";
test("production is distributed only to actually placed role-specific facilities",()=>{
 for(const [role,catalog,items] of [["Chef",chefRecipes,["coffeeDrink","herbalTea"]],["Craftsman",craftsmanRecipes,["plank","ironIngot"]]]){
  const scene=professionScene(true,true,role.toLowerCase()),points=outdoorProductionPoints(role,estateLandscape(role).filter(p=>fixtureClear(p,scene.roads,[])));
  assert.equal(points.length,role==="Chef"?1:2);
  for(const item of items){const r=catalog[item];assert.equal(estateRecipeAt(item,r,null,points),false);assert.equal(points.filter(p=>estateRecipeAt(item,r,p,points)).length,1);assert.equal(estateRecipeAt(item,r,null,[]),true);}
  assert.deepEqual(outdoorProductionPoints(role,[]),[]);
 }
});
