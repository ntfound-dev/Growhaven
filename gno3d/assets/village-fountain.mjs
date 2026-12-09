// A hollow stone basin, tiered bowl and lightweight recirculating water.
export function buildVillageFountain(T,root,{mobile=false,reduced=false,radius=2.65}={}){
 const scale=radius/2.65;root.scale.setScalar(scale);
 const stone=new T.MeshStandardMaterial({color:0xd6c5a6,roughness:.85});
 const trim=new T.MeshStandardMaterial({color:0x9d927e,roughness:.9});
 const inner=new T.MeshStandardMaterial({color:0xbebba5,roughness:.75});
 const water=new T.MeshStandardMaterial({color:0x5f9eab,roughness:.22,metalness:.08});
 const stream=new T.MeshBasicMaterial({color:0xc3e8ec,transparent:true,opacity:.66,depthWrite:false});
 const add=(geometry,material,x=0,y=0,z=0,shadow=true)=>{const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=shadow;root.add(m);return m;};
 const cylinder=(r1,r2,h,y,material,n=32)=>add(new T.CylinderGeometry(r1,r2,h,n),material,0,y);
 const lathe=(points,material)=>add(new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),mobile?32:48),material);
 cylinder(2.55,2.62,.17,.085,trim);
 cylinder(2.39,2.53,.16,.25,stone);
 lathe([[2.36,.31],[2.36,.67],[2.28,.78],[2.09,.78],[2.04,.63],[2.04,.43],[2.36,.31]],stone);
 cylinder(2.04,2.04,.045,.53,water,48);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const m=add(new T.BoxGeometry(.035,.32,.07),trim,2.355*Math.cos(a),.49,2.355*Math.sin(a));m.rotation.y=-a;}
 cylinder(.52,.63,.22,.65,trim);
 lathe([[.45,.76],[.33,.91],[.24,1.16],[.27,1.42],[.38,1.55],[.55,1.62],[.55,1.72],[0,1.72],[0,.76],[.45,.76]],stone);
 lathe([[.32,1.61],[.66,1.66],[.93,1.83],[1.02,1.97],[1.02,2.02],[.9,2.02],[.83,1.91],[.57,1.79],[.32,1.78],[.32,1.61]],stone);
 cylinder(.87,.87,.035,1.93,water);
 cylinder(.15,.24,.37,2.09,inner,16);
 const finial=add(new T.SphereGeometry(.20,16,10),stone,0,2.34);finial.scale.y=.8;
 const jets=mobile?6:8,dropGeometry=new T.SphereGeometry(.04,6,4),drops=[];
 const paths=[];
 for(let i=0;i<jets;i++){
  const a=2*Math.PI*i/jets,cs=Math.cos(a),sn=Math.sin(a);
  const path=new T.QuadraticBezierCurve3(new T.Vector3(.96*cs,1.99,.96*sn),new T.Vector3(1.65*cs,1.85,1.65*sn),new T.Vector3(1.73*cs,.57,1.73*sn));
  paths.push(path);add(new T.TubeGeometry(path,10,.027,5,false),stream,0,0,0,false);
  if(!reduced)for(let j=0;j<2;j++)drops.push({mesh:add(dropGeometry,stream,0,0,0,false),path,offset:(i/jets+j/2)%1});
 }
 const ripples=[];
 for(let i=0;i<3;i++){const material=new T.MeshBasicMaterial({color:0xd8edf0,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide});const m=add(new T.RingGeometry(.99,1.025,48),material,0,.565+i*.001,0,false);m.rotation.x=-Math.PI/2;ripples.push(m);}
 const update=t=>{for(const d of drops)d.path.getPoint((t*.75+d.offset)%1,d.mesh.position);ripples.forEach((m,i)=>{const p=(t*.35+i/3)%1;m.scale.setScalar(.65+p*1.3);m.material.opacity=(1-p)*.45;});};
 update(0);return {jets,update};
}
