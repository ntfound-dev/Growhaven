import * as T from "three";
// One static low-poly render per species, cached by the presentation.
// No requestAnimationFrame, live animal entity, or extra persistent render loop.
export function renderAnimalPreview(kind){
 if(kind!=="hen"&&kind!=="cow")return null;
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(420,280,false);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),animal=new T.Group();scene.add(animal);
 const camera=new T.PerspectiveCamera(34,1.5,.1,50);camera.position.set(4.3,3.1,6.5);camera.lookAt(0,.94,0);camera.zoom=kind==="hen"?1.68:1.45;camera.updateProjectionMatrix();
 scene.add(new T.HemisphereLight(0xfff4df,0x79916d,2.4));
 const key=new T.DirectionalLight(0xffe0b2,2.2);key.position.set(-3,5,4);scene.add(key);
 const geometries=[],materials=[];
 function mesh(geo,color,x,y,z,sx=1,sy=1,sz=1,parent=animal){const mat=new T.MeshStandardMaterial({color,roughness:.94,flatShading:true});geometries.push(geo);materials.push(mat);const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
 const ball=(color,x,y,z,sx,sy,sz)=>mesh(new T.IcosahedronGeometry(1,1),color,x,y,z,sx,sy,sz);
 const box=(color,x,y,z,sx,sy,sz)=>mesh(new T.BoxGeometry(1,1,1),color,x,y,z,sx,sy,sz);
 const cone=(color,x,y,z,r,h)=>mesh(new T.ConeGeometry(r,h,5),color,x,y,z);
 const cream=0xffedcf,red=0xbb5849,gold=0xd6a34c;
 try{
  const radius=kind==="hen"?1.12:1.52;
  const platform=mesh(new T.CylinderGeometry(radius,radius+.12,.15,12),0x78975c,0,-.06,0,1,1,.83,scene);
  mesh(new T.CircleGeometry(1,32),0x597844,0,.061,0,1.05,.6,1,scene).rotation.x=-Math.PI/2;
  if(kind==="hen"){
   ball(cream,-.13,.77,0,.82,.63,.56);ball(0xd5b68e,-.17,.82,.43,.55,.34,.19);
   ball(cream,.43,1.31,0,.38,.45,.35);ball(0xfff7e3,.51,1.43,0,.32,.32,.32);
   for(let i=0;i<3;i++)ball(red,.36+i*.13,1.75+(i===1?.08:0),0,.105,.18,.12);
   const beak=cone(gold,.86,1.40,0,.16,.3);beak.rotation.z=-Math.PI/2;
   ball(red,.73,1.17,0,.11,.19,.11);
   for(const side of [-1,1])ball(0x342f29,.62,1.48,side*.26,.065,.071,.046);
   for(let i=0;i<3;i++){const tail=ball(0xe0c9a5,-.79,.98+i*.08,(i-1)*.16,.53,.18,.13);tail.rotation.z=-.78+i*.09;}
   for(const side of [-1,1]){box(gold,-.06,.27,side*.18,.07,.43,.07);box(gold,.035,.075,side*.18,.29,.08,.09);}
   ball(0xffefd7,-.85,.23,.77,.15,.21,.15);
  }else{
   const brown=0x81583e;box(cream,-.18,.99,0,1.70,.94,.91);
   ball(brown,-.45,1.14,.46,.43,.34,.055);ball(brown,.48,1.19,-.46,.29,.38,.055);
   box(cream,.74,1.48,0,.52,.56,.66);ball(cream,1.08,1.45,0,.50,.45,.45);ball(0xdba28c,1.43,1.22,0,.27,.24,.40);
   for(const side of [-1,1]){
    ball(brown,1.0,1.76,side*.41,.16,.13,.28);ball(0x40342c,1.20,1.54,side*.35,.055,.067,.04);
    const horn=cone(0xd8bb82,.94,1.95,side*.27,.10,.32);horn.rotation.x=side*.27;
    ball(0x705046,1.63,1.24,side*.15,.028,.042,.035);
    for(const x of [-.78,.45]){box(cream,x,.42,side*.32,.21,.75,.22);box(brown,x,.12,side*.32,.24,.2,.25);}
   }
   ball(0xe0a58e,-.48,.52,0,.32,.17,.27);
   const tail=box(brown,-1.12,.8,0,.1,.77,.1);tail.rotation.z=-.28;ball(brown,-1.21,.38,0,.11,.15,.11);
  }
  animal.rotation.y=-.24;
  renderer.render(scene,camera);return renderer.domElement.toDataURL("image/png");
 }finally{for(const g of geometries)g.dispose();for(const m of materials)m.dispose();renderer.dispose();renderer.forceContextLoss();}
}
