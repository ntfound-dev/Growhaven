import test from "node:test";
import assert from "node:assert/strict";
import {estateBatchKey} from "../../../../app/world/estate-static-batches.mjs";
const mesh={isMesh:true,children:[],visible:true,geometry:{type:"BoxGeometry",parameters:{width:1,height:2,depth:3}},material:{uuid:"a",transparent:false},castShadow:true,receiveShadow:true,renderOrder:0};
test("static batches preserve geometry dimensions, material and shadow settings",()=>{
 assert.equal(estateBatchKey(mesh),estateBatchKey({...mesh}));
 assert.notEqual(estateBatchKey(mesh),estateBatchKey({...mesh,castShadow:false}));
 assert.notEqual(estateBatchKey(mesh),estateBatchKey({...mesh,geometry:{...mesh.geometry,parameters:{width:2,height:2,depth:3}}}));
 for(const bad of [{...mesh,children:[{}]},{...mesh,visible:false},{...mesh,material:{uuid:"a",transparent:true}},{...mesh,isInstancedMesh:true}])assert.equal(estateBatchKey(bad),null);
});

test("animated lantern glass is excluded from static batches",()=>assert.equal(estateBatchKey({...mesh,userData:{nightEmitter:"street"}}),null));
