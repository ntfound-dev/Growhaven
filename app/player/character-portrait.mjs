import {buildFarmAvatarRig} from "./farm-avatar-rig.mjs";
import {avatarStyle} from "./player-avatar.mjs";

// Render the base character once per appearance with the existing WebGL renderer.
// The preview owns its geometries and materials; it never mutates the game avatar.
export function createCharacterPortrait(T,renderer){
 let key=null,pixels=null;
 const size=192;
 function capture(gender){
  if(key===gender&&pixels)return pixels;
  const scene=new T.Scene();scene.background=new T.Color(0xdce4c8);
  const player=new T.Group();scene.add(player);player.rotation.y=0;
  const mesh=(parent,geometry,color,x,y,z)=>{const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.88}));m.position.set(x,y,z);parent.add(m);return m;};
  const box=(parent,x,y,z,w,h,d,color)=>mesh(parent,new T.BoxGeometry(w,h,d),color,x,y,z);
  const ball=(parent,x,y,z,r,color)=>mesh(parent,new T.IcosahedronGeometry(r,1),color,x,y,z);
  const rig=buildFarmAvatarRig({T,player,avatar:avatarStyle(gender),box,ball,mesh});
  for(const side of [-1,1])box(rig.body,side*.12,1.46,.267,.045,.065,.035,0x47392d);
  mesh(scene,new T.CylinderGeometry(.7,.76,.07,32),0xa6b68a,0,.015,0);
  scene.add(new T.HemisphereLight(0xfff0d9,0x879a75,2.3));
  const sun=new T.DirectionalLight(0xffeed7,2.6);sun.position.set(-3,5,5);scene.add(sun);
  const camera=new T.OrthographicCamera(-1.05,1.05,1.05,-1.05,.1,20);camera.position.set(0,1.36,5);camera.lookAt(0,.96,0);
  const target=new T.WebGLRenderTarget(size,size,{depthBuffer:true});target.texture.colorSpace=T.SRGBColorSpace;
  const previous=renderer.getRenderTarget(),viewport=renderer.getViewport(new T.Vector4()),scissor=renderer.getScissor(new T.Vector4()),scissorTest=renderer.getScissorTest();
  try{
   renderer.setRenderTarget(target);renderer.setScissorTest(false);renderer.render(scene,camera);
   const raw=new Uint8Array(size*size*4);renderer.readRenderTargetPixels(target,0,0,size,size,raw);
   const flipped=new Uint8ClampedArray(raw.length);
   for(let y=0;y<size;y++)flipped.set(raw.subarray((size-1-y)*size*4,(size-y)*size*4),y*size*4);
   pixels=flipped;key=gender;return pixels;
  }finally{
   renderer.setRenderTarget(previous);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);target.dispose();
   scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  }
 }
 return (canvas,gender)=>{try{if(canvas.dataset.portrait===gender)return true;const p=capture(gender),ctx=canvas.getContext("2d");if(!ctx)return false;canvas.width=size;canvas.height=size;ctx.putImageData(new ImageData(p,size,size),0,0);canvas.dataset.portrait=gender;canvas.dataset.avatarFacing="front";return true;}catch{return false;}};
}
