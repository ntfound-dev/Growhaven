import {roadMeshData} from "./roads.mjs";

// Painted terrain: low-frequency meadow color and fine ground cover in a single texture.
// Explicit RGB bytes avoid browser canvas paint recoloring of grass and roads.
export function surfaceTexture(T,renderer,kind){
 const size=256,pixels=new Uint8Array(size*size*4);
 const base=kind==="grass"?[133,180,84]:kind==="soil"?[210,176,151]:[203,178,138];
 let seed=kind==="grass"?621:914;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,variation=Math.sin(x/size*Math.PI*4)*Math.cos(y/size*Math.PI*6)*9+(r()-.5)*17;for(let k=0;k<3;k++)pixels[i+k]=Math.max(0,Math.min(255,base[k]+variation));pixels[i+3]=255;}
 const tex=new T.DataTexture(pixels,size,size,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());tex.needsUpdate=true;return tex;
}

// A single road surface with continuous texture coordinates across every junction.
export function makeRoadGeometry(T,roads){const data=roadMeshData(roads),geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(data.positions,3));geometry.setAttribute("uv",new T.Float32BufferAttribute(data.uvs,2));geometry.setIndex(data.indices);geometry.computeVertexNormals();return geometry;}
