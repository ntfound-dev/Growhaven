import test from "node:test";
import assert from "node:assert/strict";
import {clampCameraPitch,orbitHeight} from "../../../app/ui/camera-gestures.mjs";
import {fadeOpacity,canopyOccludes,fadeSceneObject} from "../../../app/world/occlusion-fade.mjs";
import {treeKind,TREE_KINDS,groundCoverSites,canopyProfile} from "../../../app/world/vegetation.mjs";
test("camera elevation stays above ground and preserves original camera at zero pitch",()=>{
 const base=orbitHeight(9.8,7.6);assert.ok(Math.abs(base.distance-9.8)<1e-8);assert.ok(Math.abs(base.height-7.6)<1e-8);
 assert.ok(orbitHeight(9.8,7.6,.4).height>base.height);assert.ok(orbitHeight(9.8,7.6,-.4).height<base.height);assert.equal(clampCameraPitch(100),.52);assert.equal(clampCameraPitch(-100),-.42);
});
test("occlusion fades gradually and only along the actual camera ray",()=>{
 assert.ok(fadeOpacity(1,.23,.016)<1&&fadeOpacity(1,.23,.016)>.23);
 assert.equal(fadeOpacity(.23,1,1),1);
 assert.equal(canopyOccludes({x:0,y:0,z:0},{x:0,y:8,z:10},0,5,3,1.5),true);
 assert.equal(canopyOccludes({x:0,y:0,z:0},{x:0,y:8,z:10},0,5,-8,1.5),false);
 const material={opacity:1,transparent:false,depthWrite:true,clone(){return {...this};}},mesh={isMesh:true,material,castShadow:true},root={traverse(fn){fn(mesh);}};
 fadeSceneObject(root,.23,.1);assert.notEqual(mesh.material,material);assert.equal(material.opacity,1);assert.equal(mesh.castShadow,false);fadeSceneObject(root,1,1);assert.equal(mesh.material,material);assert.equal(mesh.castShadow,true);
});
test("four tree forms are stable and do not alter gameplay tree IDs",()=>{assert.equal(new Set(TREE_KINDS.map(k=>k.name)).size,4);assert.equal(treeKind(4),treeKind(0));});

test("decorative ground cover is deterministic, spaced and keeps protected ground clear",()=>{
 const clear=(x,z,r)=>Math.abs(x)>2+r&&Math.hypot(x,z)>4+r;
 const a=groundCoverSites({clear,count:30}),b=groundCoverSites({clear,count:30});assert.deepEqual(a,b);assert.equal(a.length,30);
 for(const p of a)assert.ok(clear(p.x,p.z,p.r));
 for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)assert.ok(Math.hypot(a[i].x-a[j].x,a[i].z-a[j].z)>=a[i].r+a[j].r+.8);
});

test("tree species have distinct silhouettes, bark and foliage",()=>{
 assert.deepEqual(TREE_KINDS.map(t=>t.name),["oak","birch","pine","maple"]);
 assert.equal(new Set(TREE_KINDS.map(t=>JSON.stringify(canopyProfile(t)))).size,4);
 assert.ok(Math.max(...canopyProfile(treeKind(1)).map(r=>r[0]))>Math.max(...canopyProfile(treeKind(0)).map(r=>r[0])));
 assert.equal(canopyProfile(treeKind(2)).at(-1)[1],0);assert.notEqual(treeKind(0).bark,treeKind(1).bark);
});

import {buildAvatarEyes,sleepBlend} from "../../../app/player/avatar-eyes.mjs";
test("sleep closes both eyes and waking restores them",()=>{const meshes=[],face=buildAvatarEyes({},()=>{const m={visible:true,rotation:{}};meshes.push(m);return m;});face.setClosed(true);assert.deepEqual(meshes.map(m=>m.visible),[false,true,false,true]);face.setClosed(false);assert.deepEqual(meshes.map(m=>m.visible),[true,false,true,false]);assert.equal(sleepBlend(0,5,false,false),0);assert.equal(sleepBlend(1,5,true,true),1);assert.equal(sleepBlend(1,0,true,true),0);});
