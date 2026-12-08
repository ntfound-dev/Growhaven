// Dedicated ranch tools, not crop tools. Shared blade geometry keeps mobile cost low.
export function createRanchProps(T,leftHand,rightHand){
 const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
 const materials=new Map(),boxGeo=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,12);
 const mesh=(p,geo,color,x,y,z,sx,sy,sz)=>{if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.85}));const m=new T.Mesh(geo,materials.get(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;p.add(m);return m;};
 const feed=group(leftHand,0,-.23,.12),grain=group(leftHand,0,-.23,.12),bucket=group(rightHand,0,-.10,.12);
 for(let i=0;i<26;i++){const a=i*2.39996,r=.035+.105*Math.sqrt((i+1)/26),blade=mesh(feed,boxGeo,[0x668438,0x81994a,0xa6b55c,0xc0a757][i%4],Math.cos(a)*r,.02+(i%5)*.012,Math.sin(a)*r,.035,.34+(i%4)*.065,.022);blade.rotation.set(Math.sin(a)*.4, a,Math.cos(a)*.5);}
 const tie=mesh(feed,cyl,0xb18c51,0,-.055,0,.125,.055,.125);
 mesh(grain,boxGeo,0xb98c51,0,-.09,0,.29,.20,.27);mesh(grain,boxGeo,0xe1c27e,0,.025,0,.27,.035,.25);
 for(let i=0;i<12;i++)mesh(grain,boxGeo,0xcfa443,(i%4-1.5)*.055,.053,(Math.floor(i/4)-1)*.07,.045,.025,.045);
 mesh(bucket,new T.CylinderGeometry(.17,.135,.29,12,1,true),0x879e9f,0,-.17,0,1,1,1);mesh(bucket,cyl,0x748889,0,-.31,0,.135,.035,.135);
 mesh(bucket,cyl,0x72b3c9,0,-.08,0,.153,.025,.153);
 const handle=mesh(bucket,new T.TorusGeometry(.168,.016,6,14,Math.PI),0x596f70,0,-.025,0,1,1,1);handle.rotation.z=Math.PI;
 const outlet=group(bucket,0,-.055,.145);
 const shovel=group(rightHand,0,-.10,.08);mesh(shovel,boxGeo,0x9d774b,0,-.34,0,.065,.76,.065);const blade=mesh(shovel,boxGeo,0x89999a,0,-.79,.035,.25,.29,.045);blade.rotation.x=-.18;mesh(shovel,boxGeo,0x647678,0,.04,0,.20,.065,.07);const scoop=group(shovel,0,-.81,.07);
 const eggs=group(leftHand,0,-.20,.12);mesh(eggs,boxGeo,0xb18b55,0,-.10,0,.32,.16,.24);const eggGeo=new T.SphereGeometry(1,10,8);for(const x of [-.08,.08])mesh(eggs,eggGeo,0xf5e6c9,x,.035,0,.048,.066,.048);
 const manure=group(leftHand,0,-.17,.12);mesh(manure,new T.CylinderGeometry(.16,.12,.25,12,1,true),0x89735c,0,-.14,0,1,1,1);mesh(manure,cyl,0x79563c,0,-.25,0,.12,.03,.12);const manureHandle=mesh(manure,new T.TorusGeometry(.16,.014,6,14,Math.PI),0x5d5447,0,-.015,0,1,1,1);manureHandle.rotation.z=Math.PI;const manureTop=group(manure,0,-.035,0);
 const smoker=group(rightHand,0,-.11,.13);mesh(smoker,cyl,0x88918c,0,-.14,0,.11,.25,.11);mesh(smoker,new T.ConeGeometry(.11,.13,12),0x777d76,0,.045,0,1,1,1);mesh(smoker,boxGeo,0x976a43,.13,-.13,0,.09,.22,.18);const smokeTip=group(smoker,0,.13,0);
 const hiveTool=group(rightHand,0,-.14,.10);mesh(hiveTool,boxGeo,0x9aa19a,0,-.08,0,.055,.31,.035);mesh(hiveTool,boxGeo,0x777f79,0,-.23,.025,.11,.055,.09);
 const honeyFrame=group(rightHand,0,-.13,.12);mesh(honeyFrame,boxGeo,0xe0ab41,0,-.15,0,.28,.26,.055);for(const x of [-.16,.16])mesh(honeyFrame,boxGeo,0x9a6d3d,x,-.15,0,.035,.34,.09);for(const y of [.02,-.32])mesh(honeyFrame,boxGeo,0x9a6d3d,0,y,0,.36,.045,.09);
 const honeyJar=group(leftHand,0,-.17,.10);mesh(honeyJar,cyl,0xc98f2c,0,-.12,0,.125,.22,.125);mesh(honeyJar,cyl,0xe9cf9a,0,.005,0,.13,.045,.13);
 const syrup=group(rightHand,0,-.14,.12);mesh(syrup,cyl,0xe0bf7a,0,-.14,0,.12,.24,.12);mesh(syrup,cyl,0xa7834b,0,.015,0,.075,.065,.075);const syrupTip=group(syrup,0,.045,.075);
 function hide(){syrup.visible=false;syrup.rotation.x=0;smoker.visible=hiveTool.visible=honeyFrame.visible=honeyJar.visible=false;feed.visible=grain.visible=bucket.visible=shovel.visible=eggs.visible=manure.visible=false;bucket.rotation.x=0;}
 function show(action,preview,kind,tilt){hide();if(action==="feed"){const p=preview&&kind==="cow"?feed:grain;p.visible=true;return p;}if(action==="beeFeed"){syrup.visible=true;syrup.rotation.x=tilt;return syrupTip;}if(action==="water"||action==="beeWater"){bucket.visible=true;bucket.rotation.x=tilt;return outlet;}if(action==="clean"){shovel.visible=true;manure.visible=kind==="hen";return scoop;}if(action==="eggs"){eggs.visible=true;return eggs;}if(action==="beeCare"){hiveTool.visible=true;return hiveTool;}if(action==="smokeHive"){smoker.visible=true;return smokeTip;}if(action==="honey"){honeyFrame.visible=honeyJar.visible=true;return honeyFrame;}return null;}
 hide();return {hide,show,manureDestination(out){return manureTop.getWorldPosition(out);}};
}
