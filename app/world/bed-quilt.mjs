// A single deformable quilt anchored to the mattress in room coordinates.
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{const t=clamp(v);return t*t*(3-2*t);};
export const FARM_QUILT=Object.freeze({x:-1.8,foot:-.73,fold:-1.75,chest:-1.83,width:1.42,top:.88,edge:.79,lift:.49});
export const ESTATE_QUILT=Object.freeze({x:-1.9,foot:-.20,fold:-1.79,chest:-1.59,width:1.35,top:.745,edge:.675,lift:.47});
export function quiltCoverage(pose){return smooth((pose-.65)/.33);}
const columns=[-1,-.94,-.76,-.70,-.37,-.33,0,.33,.37,.70,.76,.94,1],rows=[0,.025,.09,.25,.28,.49,.52,.73,.76,.94,1];
export function quiltVertex(spec,u,v,coverage){
 const k=clamp(coverage),head=spec.fold+(spec.chest-spec.fold)*k,edge=1-smooth((Math.abs(u)-.76)/.24);
 return [spec.x+u*spec.width/2,spec.edge+(spec.top-spec.edge)*edge+spec.lift*k*edge*(.95+.05*Math.sin(v*Math.PI))+.008*Math.sin(v*22)*edge,v===1?spec.foot:head+(spec.foot-head)*v];
}
export function buildBedQuilt(T,parent,spec,color){
 const positions=new Float32Array(columns.length*rows.length*3),colors=[],indices=[],tint=new T.Color(color),stitch=new T.Color(0xf3dbb8),c=new T.Color();
 for(let j=0;j<rows.length;j++)for(let i=0;i<columns.length;i++){
  const seam=i===0||i===columns.length-1||[4,8].includes(i)||[1,4,6,8,10].includes(j);
  c.copy(tint).lerp(stitch,seam?.22:((i+j)%2?.035:0));colors.push(c.r,c.g,c.b);
  if(j<rows.length-1&&i<columns.length-1){const a=j*columns.length+i,b=a+1,d=a+columns.length,e=d+1;indices.push(a,d,b,b,d,e);}
 }
 const geometry=new T.BufferGeometry(),attribute=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute("position",attribute);geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));geometry.setIndex(indices);
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
 mesh.name="bed-quilt";mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
 let last=-1;
 function setCoverage(value){const k=clamp(value);if(k===last||Math.abs(k-last)<.001&&k!==0&&k!==1)return;last=k;
  let n=0;for(const v of rows)for(const u of columns){positions.set(quiltVertex(spec,u,v,k),n);n+=3;}
  attribute.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
 }
 setCoverage(0);return {mesh,setCoverage,get coverage(){return last;}};
}
