// Read-only renderer adapter for the same outdoor buildings used by the owner.
import {buildEstateDecor} from "../estate-decor.mjs";
import {rect} from "../rooms.mjs";
import {batchEstateDecor} from "./estate-static-batches.mjs";
export function mountVisitEstateDecor(T,scene,layout,obstacles){
 if(!layout.estate)return [];
 const firstDecor=scene.children.length,materials=new Map();
 const material=c=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c}));return materials.get(c);};
 const group=(x,z)=>{const g=new T.Group();g.position.set(x,0,z);scene.add(g);return g;};
 const mesh=(g,geo,c,x,y,z)=>{const m=new T.Mesh(geo,material(c));m.position.set(x,y,z);g.add(m);return m;};
 const box=(g,x,y,z,w,h,d,c)=>mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z);
 const cyl=(g,x,y,z,rt,rb,h,c,n=8)=>mesh(g,new T.CylinderGeometry(rt,rb,h,n),c,x,y,z);
 const roof=(g,w,d,y,c)=>{const geo=new T.BufferGeometry(),a=w/2,b=d/2,h=1.2;
 geo.setAttribute("position",new T.Float32BufferAttribute([-a,0,-b,a,0,-b,0,h,-b,-a,0,b,0,h,b,a,0,b,-a,0,-b,0,h,-b,0,h,b,-a,0,-b,0,h,b,-a,0,b,a,0,-b,a,0,b,0,h,b,a,0,-b,0,h,b,0,h,-b],3));geo.computeVertexNormals();const m=mesh(g,geo,c,0,y,0);m.material=m.material.clone();m.material.side=T.DoubleSide;return m;};
 // Full building footprints are reserved for placement; interior walls retain their
 // own walking collision. Only new outdoor colliders are added to the walker.
 const f=layout.fountain,placement=[...layout.buildings.map(b=>rect(b.x,b.z,b.w,b.d)),rect(f.x,f.z,f.r*2,f.r*2)],initial=placement.length;
 const plane=(x,z,w,d,y,c)=>box(scene,x,y,z,w,.022,d,c);
 const fenceLine=(ax,az,bx,bz)=>{const len=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(len/1.4));for(let i=0;i<=n;i++)box(scene,ax+(bx-ax)*i/n,.5,az+(bz-az)*i/n,.14,1,.14,0x765338);
 for(const y of [.32,.72]){const m=box(scene,(ax+bx)/2,y,(az+bz)/2,len,.13,.12,0xa98956);m.rotation.y=-Math.atan2(bz-az,bx-ax);}
 placement.push(rect((ax+bx)/2,(az+bz)/2,Math.abs(bx-ax)+.18,Math.abs(bz-az)+.18));};
 const sign=(name,x,z,y,{width=3.3}={})=>{const canvas=document.createElement("canvas");canvas.width=256;canvas.height=64;const ctx=canvas.getContext("2d");if(!ctx)return;ctx.fillStyle="#795a38";ctx.fillRect(0,0,256,64);ctx.strokeStyle="#d7b77a";ctx.strokeRect(3,3,250,58);ctx.fillStyle="#fff1d5";ctx.font="bold 19px Georgia";ctx.textAlign="center";ctx.fillText(name,128,39,242);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const sprite=new T.Sprite(new T.SpriteMaterial({map:texture}));sprite.position.set(x,y,z);sprite.scale.set(width,width/4,1);scene.add(sprite);};
 const flowers=(x,z,rotation=0,length=1.65)=>{const g=group(x,z);g.rotation.y=rotation;box(g,0,.13,0,length,.26,.68,0x79563b);for(let i=0;i<5;i++){const a=(i/4-.5)*(length-.3);cyl(g,a,.41,0,.025,.025,.3,0x648b4c,5);mesh(g,new T.IcosahedronGeometry(.12,0),[0xf3d18a,0xe6ab88,0xf3e6bf][i%3],a,.59,0);}placement.push(rect(x,z,length*Math.abs(Math.cos(rotation))+.7*Math.abs(Math.sin(rotation)),length*Math.abs(Math.sin(rotation))+.7*Math.abs(Math.cos(rotation))));};
 const bench=(x,z,rotation=0)=>{const g=group(x,z);g.rotation.y=rotation;box(g,0,.52,0,1.65,.12,.52,0xa98956);box(g,0,.86,-.25,1.65,.3,.1,0xa98956);for(const a of [-.65,.65])box(g,a,.25,0,.13,.5,.5,0x765338);placement.push(rect(x,z,1.75*Math.abs(Math.cos(rotation))+.65*Math.abs(Math.sin(rotation)),1.75*Math.abs(Math.sin(rotation))+.65*Math.abs(Math.cos(rotation))));};
 const lamp=(x,z)=>{const g=group(x,z);cyl(g,0,1,0,.07,.12,2,0x765338);box(g,0,2.12,0,.28,.34,.28,0xeac57b);box(g,0,2.34,0,.4,.12,.4,0x765338);placement.push(rect(x,z,.42,.42));};
 const crate=(x,z,k=1)=>{box(scene,x,.32*k,z,.72*k,.64*k,.72*k,0x9a754c);placement.push(rect(x,z,.76*k,.76*k));};
 const barrel=(x,z)=>{cyl(scene,x,.44,z,.32,.34,.88,0x916745,10);placement.push(rect(x,z,.7,.7));};
 cyl(scene,f.x,.15,f.z,f.r,f.r,.3,0xb9b2a0,24);cyl(scene,f.x,.32,f.z,f.r-.25,f.r-.25,.05,0x83b8c3,24);cyl(scene,f.x,.65,f.z,.46,.62,.8,0xb9b2a0,12);obstacles.push(rect(f.x,f.z,f.r*2,f.r*2));
 const placed=buildEstateDecor({estate:layout.estate,group,box,cyl,roof,rect,obstacles:placement,plane,pathMat:0xd4bc8d,sign,flowers,bench,lamp,crate,barrel,fenceLine,paved:[...layout.paved]});
 obstacles.push(...placement.slice(initial));batchEstateDecor(T,scene,scene.children.slice(firstDecor));return placed;
}
