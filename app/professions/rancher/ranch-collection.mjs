// Resolve only the specific animal at a physical collection station.
// The fresh owned portfolio must agree with the currently displayed token.
export function ranchCollectionStation(point){
 if(point?.type!=="barn"||!Number.isInteger(point.slot)||point.slot<0)return null;
 if(point.kind==="hen"&&point.zone==="eggs")return {action:"CollectHen",visual:"eggs",label:"Collect eggs"};
 if(point.kind==="cow"&&point.zone==="rear")return {action:"CollectCow",visual:"milk",label:"Collect milk"};
 return null;
}
export function ranchCollectionCommand(point,data,displayedId,now){
 const station=ranchCollectionStation(point);
 if(!station||data?.kind!==point.kind||!Number.isSafeInteger(displayedId)||displayedId<1||!Number.isSafeInteger(now)||now<0)return null;
 const animal=data.animals?.[point.slot],care=animal?.status,growth=animal?.growth;
 if(!animal||animal.id!==displayedId||animal.price!==0||!care||care.legacy||care.kind!==point.kind||!Number.isSafeInteger(care.ready)||care.ready<=0||care.ready>now)return null;
 if(!growth||growth.sex!=="female"||growth.stage!=="adult")return null;
 return {action:station.action,args:[displayedId]};
}
