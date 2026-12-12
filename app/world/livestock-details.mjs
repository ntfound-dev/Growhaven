// Roof detail is a single instanced draw call.
export function buildLivestockRoofTiles(T,g){
 const rows=8,cols=12,tiles=new T.InstancedMesh(new T.BoxGeometry(.46,.065,.36),new T.MeshStandardMaterial({color:0xffffff,roughness:.94}),2*rows*cols);
 const o=new T.Object3D(),color=new T.Color(),slope=Math.atan2(1.2,3.125),palette=[0xa6654c,0xb27152,0x9b5942,0xc07b5b];let i=0;
 for(const side of [-1,1])for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const x=side*(row+.5)*3.125/rows,z=-2.275+(col+.5)*4.55/cols;
  o.position.set(x,2.88+1.2*(1-Math.abs(x)/3.125)+.045,z);o.rotation.set(0,0,-side*slope);o.updateMatrix();tiles.setMatrixAt(i,o.matrix);tiles.setColorAt(i++,color.set(palette[(row*7+col*3+(side>0?1:0))%4]));
 }
 tiles.receiveShadow=true;tiles.computeBoundingSphere();g.add(tiles);return tiles;
}
export function buildLivestockFacade({T,g,box,mesh,makeSign}){
 const dark=0x62432e,oak=0x986a43,light=0xc6a16c;
 const beam=(ax,ay,bx,by,z,w=.14)=>{const m=box(g,(ax+bx)/2,(ay+by)/2,z,Math.hypot(bx-ax,by-ay),w,.18,dark);m.rotation.z=Math.atan2(by-ay,bx-ax);};
 for(const side of [-1,1]){beam(0,4.08,side*3.13,2.88,2.28,.20);box(g,side*3.10,2.86,0,.14,.15,4.68,dark);beam(side*2.62,2.08,side*2.02,2.70,1.91,.14);}
 box(g,0,4.10,0,.20,.15,4.70,0xb57450);box(g,0,2.78,2.26,6.2,.19,.20,dark);box(g,0,3.26,2.30,.17,.74,.18,dark);
 box(g,0,3.18,2.36,3.95,.63,.15,dark);box(g,0,3.18,2.45,3.77,.49,.065,oak);makeSign?.(g);
 for(const x of [-1.68,0,1.68]){for(const a of [-.62,.62])box(g,x+a,.67,1.89,.055,.61,.035,dark);for(const y of [.39,.95])box(g,x,y,1.89,1.21,.055,.035,light);}
 for(let i=0;i<11;i++)box(g,-2.5+i*.5,1.43,-1.72,.47,2.35,.07,i%2?0xa47c51:0xb38a5b);
 for(const x of [-1.73,1.73]){for(const y of [1.52,2.04])box(g,x,y,-1.53,1.23,.085,.37,dark);for(let i=0;i<3;i++)box(g,x-.39+i*.38,1.70,-1.54,.26,.28,.25,i%2?0xc5a575:0x8f6845);}
}
export function buildLivestockForecourt({T,g,box,mesh,obstacles,station,scale,footprint}){
 for(const side of [-1,1]){
  const x=side*4.55,z=3.24;box(g,x,.18,z,2.15,.36,.66,0x79573b);box(g,x,.365,z,1.99,.04,.51,0x57452f);
  for(let i=0;i<7;i++){const a=x-.82+i*.27,zz=z+(i%2?.12:-.12);box(g,a,.49,zz,.045,.25,.045,0x477843);const leaf=mesh(g,new T.IcosahedronGeometry(.13,0),0x6d9952,a,.51,zz);leaf.scale.set(1.4,.55,.8);mesh(g,new T.IcosahedronGeometry(.095,0),[0xe5bc63,0xf1e1c5,0xc97c75][i%3],a,.65,zz);}
  for(const a of [-1,1])box(g,x+a*1.03,.19,z,.10,.38,.72,0xc09a65);obstacles.push(footprint(station,scale,x,z,2.15,.72));
 }
 for(const side of [-1,1])for(let i=0;i<5;i++)box(g,side*1.6,.026,2.8+i*.43,.14,.015,.40,0xb59a75);
}
