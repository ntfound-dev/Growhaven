import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {createSceneMeshes} from "../app/world/scene-meshes.mjs";
import {surfaceTexture,makeRoadGeometry} from "../app/world/farm-terrain.mjs";
import {farmRoads} from "../app/world/layout.mjs";
import {rect} from "../app/world/rooms.mjs";
import {moveVillage} from "../app/village/village-movement.mjs";
import {createVillageSession} from "../app/chain/village-session.mjs";
import {createVillageSession as publicSession} from "../app/village/village-trade.mjs";
import {productionActions,journalFieldRows} from "../app/player/journal-model.mjs";
import {productionActions as publicActions,journalFieldRows as publicRows} from "../app/player/world-profile-panel.mjs";
import {sessionFeedback} from "../app/ui/wallet-feedback.mjs";

test("scene primitive factories cache materials within each scene, not globally",()=>{
 const a=createSceneMeshes(T),b=createSceneMeshes(T),root=new T.Group();
 const box=a.box(root,1,2,3,2,2,2,0xff0000);
 assert.deepEqual(box.position.toArray(),[1,2,3]);
 assert.equal(root.children[0],box);
 assert.equal(box.castShadow,true);
 assert.equal(box.receiveShadow,true);
 assert.equal(box.material,a.mat(0xff0000));
 assert.notEqual(box.material,b.mat(0xff0000));
});

test("terrain textures remain deterministic and road geometry contains valid attributes",()=>{
 const renderer={capabilities:{getMaxAnisotropy:()=>16}};
 const a=surfaceTexture(T,renderer,"soil"),b=surfaceTexture(T,renderer,"soil");
 assert.deepEqual(a.image.data,b.image.data);
 assert.equal(a.image.width,256);
 assert.equal(a.anisotropy,4);
 assert.equal(a.wrapS,T.RepeatWrapping);
 const road=makeRoadGeometry(T,farmRoads(true));
 assert.ok(road.index.count>0);
 assert.equal(road.attributes.position.count,road.attributes.uv.count);
 assert.equal(road.attributes.normal.count,road.attributes.position.count);
 a.dispose();b.dispose();road.dispose();
});

test("village movement respects its estate boundary and cannot cross a wall",()=>{
 const edge=moveVillage(0,0,5,0,[],2);
 assert.equal(edge.x,2);
 const wall=moveVillage(0,0,3,0,[rect(1,0,.2,3)],5);
 assert.ok(wall.x<.9);
 assert.equal(wall.z,0);
});

test("extracted modules preserve the public function identities and pending-request copy",()=>{
 assert.equal(publicSession,createVillageSession);
 assert.equal(publicActions,productionActions);
 assert.equal(publicRows,journalFieldRows);
 assert.match(sessionFeedback(new Error("unknown approval")),/Do not resend an unresolved request/);
});

import {createCropMeshes} from "../app/professions/farmer/crop-meshes.mjs";
import {renderVillageMinimap} from "../app/village/village-minimap.mjs";
import {professionScene} from "../app/world/profession-estates.mjs";
import {createJournalInventory} from "../app/player/journal-inventory.mjs";

test("crop renderer creates bounded instanced meshes and renders mature corn",()=>{
 const dummy=new T.Object3D(),root=new T.Group();
 const renderer=createCropMeshes(T,(obj,i,x,y,z,sx,sy,sz,rx,ry,rz)=>{
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix);
 });
 const parts=renderer.vegetableMeshes(root);
 assert.equal(root.children.length,5);
 renderer.vegetablePlant(parts,"corn",0,0,1,0);
 assert.ok(parts.stem.count>0);
 assert.equal(parts.cob.count,2);
 for(let i=0;i<150;i++)renderer.vegetablePlant(parts,"corn",0,0,1,i);
 for(const mesh of Object.values(parts))assert.ok(mesh.count<=112);
});

function mockDocument(){
 const elements=new Map();
 const node=()=>({children:[],attrs:{},dataset:{},style:{},classList:{toggle(){}},setAttribute(k,v){this.attrs[k]=String(v);},append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;}});
 return {getElementById(id){if(!elements.has(id))elements.set(id,node());return elements.get(id);},createElement:node,createElementNS:node};
}
test("village minimap renders the canonical station set and the actual fountain",()=>{
 const doc=mockDocument(),layout=professionScene(true,false,null);
 renderVillageMinimap({doc,layout,estate:null,edge:layout.edge,worldScale:2.4});
 const stations=doc.getElementById("map-stations").children;
 assert.equal(stations.length,layout.map.length);
 assert.ok(stations.some(s=>s.attrs["data-map-station"]==="ranks"));
 assert.ok(doc.getElementById("map-fountain").attrs.r>0);
 assert.equal(doc.getElementById("map-station-labels").children.length,layout.map.length);
});
test("journal needs render actual values and keep unavailable inventory explicit",()=>{
 const doc=mockDocument(),journal=createJournalInventory(doc);
 journal.renderItems(null,null,false);
 assert.equal(doc.getElementById("world-profile-inventory").textContent,"Inventory unavailable");
 journal.renderNeeds({energy:60,satiety:40,hydration:80,happiness:90});
 const rows=doc.getElementById("world-profile-needs").children;
 assert.deepEqual(rows.map(r=>r.dataset.need),["energy","satiety","hydration","happiness"]);
 assert.deepEqual(rows.map(r=>r.children[2].value),[60,40,80,90]);
});
