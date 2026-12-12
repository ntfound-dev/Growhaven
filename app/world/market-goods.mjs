// Distinct, decorative stock silhouettes. Nothing here is a trade quote.
const WOOD=0x815b39, PAPER=0xf0dfb8;
export function buildMarketGoods({T,p,box,mesh},id){
 const y=1.27,front=.55;
 const tray=(x,z=front)=>{box(p,x,y+.08,z,.56,.16,.72,WOOD);for(const side of [-1,1])box(p,x+side*.26,y+.18,z,.045,.10,.72,0xb9935e);};
 const ball=(x,yy,z,sx,sy,sz,color)=>{const m=mesh(p,new T.IcosahedronGeometry(1,0),color,x,yy,z);m.scale.set(sx,sy,sz);return m;};
 const jar=(x,z,color)=>{mesh(p,new T.CylinderGeometry(.13,.17,.29,10),color,x,y+.16,z);mesh(p,new T.CylinderGeometry(.09,.11,.08,10),0xc3a36c,x,y+.345,z);};
 const sack=(x,z,color)=>{ball(x,y+.25,z,.22,.26,.24,color);box(p,x,y+.49,z,.16,.065,.17,WOOD);};
 const crate=(x,z)=>{box(p,x,y+.16,z,.53,.32,.61,WOOD);for(const a of [-.21,.21])box(p,x+a,y+.16,z+.31,.07,.32,.04,0xb9935e);};
 if(id==="farmer"){
  for(const x of [-.59,0,.59])tray(x);
  for(let i=0;i<5;i++){const x=-.79+(i%3)*.18,z=front-.19+Math.floor(i/3)*.25;ball(x,y+.25,z,.075,.15,.10,0xd48b47);box(p,x,y+.42,z,.035,.16,.05,0x668b4d);}
  sack(0,front,0xbda572);jar(.59,front,0x76945a);
 }else if(id==="rancher"){
  sack(-.59,front,0xb69759);sack(0,front,0xd0b77e);jar(.59,front,0xc7974c);
  for(const x of [-.59,0])box(p,x,y+.27,front+.21,.19,.16,.025,0xe2d6af);
 }else if(id==="chef"){
  tray(-.59);tray(0);crate(.59,front);
  for(let i=0;i<5;i++)ball(-.79+(i%3)*.18,y+.23,front-.19+Math.floor(i/3)*.25,.08,.11,.08,0xf1e5cc);
  for(let i=0;i<3;i++)ball((i-1)*.16,y+.24,front,.12,.12,.12,0xb5543c);
  for(let i=0;i<2;i++){jar(.45+i*.27,front,0xe2dfc9);}
 }else if(id==="craftsman"){
  for(let i=0;i<4;i++)box(p,-.57,y+.055+i*.095,front,.48,.085,.71,0xa77849);
  tray(0);for(let i=0;i<3;i++)ball((i-1)*.15,y+.26,front,.13,.12,.15,0x868e87);
  for(let i=0;i<3;i++)box(p,.57,y+.055+i*.10,front,.44,.09,.65,0x9caba7);
 }else if(id==="daily"){
  for(const x of [-.59,0])tray(x);
  for(let i=0;i<2;i++){const x=-.59,z=front-.16+i*.32;ball(x,y+.27,z,.22,.16,.12,0xd6a054);for(const a of [-.07,.07])box(p,x+a,y+.40,z,.035,.012,.16,0xf2ce86);}
  ball(0,y+.27,front,.19,.15,.19,0xc78a55);jar(.59,front,0x78a7b6);jar(.59,-.02,0xa4c2be);
 }else if(id==="services"){
  box(p,-.52,y+.055,front,.54,.085,.44,PAPER);box(p,-.52,y+.105,front,.018,.012,.40,WOOD);
  for(let i=0;i<3;i++)mesh(p,new T.CylinderGeometry(.085,.085,.035,10),0xe3bd61,.04,y+.04+i*.035,front);
  box(p,.58,y+.12,front,.40,.24,.42,WOOD);box(p,.58,y+.25,front,.44,.06,.46,0xb79159);
 }
}
