// Shared storage and carried food props.
export function createFarmFoodModels({T,box,ball,mesh}){
 function eggModel(node,x,y,z){const e=ball(node,x,y,z,.105,0xf5e2be);e.scale.set(.8,1.20,.8);return e}
 function milkJug(node){mesh(node,new T.CylinderGeometry(.12,.14,.31,10),0xece9d6,0,.15,0);mesh(node,new T.CylinderGeometry(.085,.12,.10,10),0xece9d6,0,.355,0);mesh(node,new T.CylinderGeometry(.086,.086,.045,10),0x6e99a5,0,.425,0);box(node,0,.18,.13,.15,.13,.025,0x8eafbc)}
 return {eggModel,milkJug};
}
