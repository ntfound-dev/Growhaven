// Continuous sandstone paving in world coordinates. No collision or wallet state.
export const PAVING_PERIOD=4.8;
export function pavingUV(x,z){return [x/PAVING_PERIOD,z/PAVING_PERIOD];}
export function createVillagePaving(T,renderer){
 const size=256,tile=32,bytes=new Uint8Array(size*size*4);
 const hash=(x,y)=>{let n=Math.imul(x+31,374761393)^Math.imul(y+73,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const row=Math.floor(y/tile),shift=(row%2)*tile/2,xx=(x+shift)%size,col=Math.floor(xx/tile),u=xx%tile,v=y%tile;
  const edge=Math.min(u,v,tile-1-u,tile-1-v),joint=edge<1;
  const tone=(hash(col,row)-.5)*17+(hash(x,y)-.5)*4;
  const bevel=edge===1?-6:edge===2?4:0,i=(y*size+x)*4;
  for(let c=0;c<3;c++)bytes[i+c]=Math.round(Math.max(0,Math.min(255,(joint?[152,139,115]:[199,181,147])[c]+(joint?0:tone+bevel))));
  bytes[i+3]=255;
 }
 const texture=new T.DataTexture(bytes,size,size,T.RGBAFormat);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());texture.needsUpdate=true;
 return new T.MeshStandardMaterial({map:texture,roughness:.93});
}
export function alignPavingUV(T,mesh){
 mesh.updateMatrixWorld(true);const pos=mesh.geometry.attributes.position,uv=new Float32Array(pos.count*2),p=new T.Vector3();
 for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);const [u,v]=pavingUV(p.x,p.z);uv[i*2]=u;uv[i*2+1]=v;}
 mesh.geometry.setAttribute("uv",new T.BufferAttribute(uv,2));return mesh;
}
export function roundedStreetGeometry(T,width,length){
 const x=width/2,y=length/2,r=Math.min(.68,x,y),s=new T.Shape();
 s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);s.closePath();
 return new T.ShapeGeometry(s,6);
}
