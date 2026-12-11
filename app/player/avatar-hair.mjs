// Shared female hair geometry, visible beneath the hat from every camera angle.
export function addFemaleHair(T,body,mesh,ball,color){
 const pieces=[];
 for(const side of [-1,1]){
  const lock=mesh(body,new T.CapsuleGeometry(.082,.27,4,8),color,side*.245,1.36,.07);lock.rotation.z=side*-.12;pieces.push(lock);
 }
 const braid=mesh(body,new T.CapsuleGeometry(.105,.34,4,8),color,-.25,1.20,-.15);braid.rotation.z=-.19;pieces.push(braid);
 const tie=ball(body,-.296,.99,-.15,.078,0x9c5944);
 return {pieces,tie};
}
