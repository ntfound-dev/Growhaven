export function createSceneMeshes(T){
 const mats=new Map();
 function mat(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.88}));return mats.get(c)}
 function mesh(parent,g,c,x,y,z){const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
 function box(p,x,y,z,w,h,d,c){return mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z)}
 function cone(p,x,y,z,r,h,c,n=7){return mesh(p,new T.ConeGeometry(r,h,n),c,x,y,z)}
 function ball(p,x,y,z,r,c){return mesh(p,new T.IcosahedronGeometry(r,1),c,x,y,z)}
 return {mat,mesh,box,cone,ball};
}

// Same gable silhouette for owner and visitor scenes.
export function createGableRoof(T,mesh){function roof(p,w,d,y,color){const geo=new T.BufferGeometry();const a=w/2,b=d/2,H=1.2;geo.setAttribute("position",new T.Float32BufferAttribute([-a,0,-b,a,0,-b,0,H,-b,-a,0,b,0,H,b,a,0,b,-a,0,-b,0,H,-b,0,H,b,-a,0,-b,0,H,b,-a,0,b,0,H,-b,a,0,-b,a,0,b,0,H,-b,a,0,b,0,H,b],3));geo.computeVertexNormals();const m=mesh(p,geo,color,0,y,0);m.material=m.material.clone();m.material.side=T.DoubleSide;return m;}return roof;}
