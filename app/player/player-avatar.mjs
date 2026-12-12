// Appearance preference only. No wallet identity, asset ownership or gameplay effects.
const KEY="growhaven-avatar-v1";
const STYLES=Object.freeze({male:Object.freeze({id:"male",shirt:0x376c70,apron:0x547b76,hair:0x59412d}),female:Object.freeze({id:"female",shirt:0x98664f,apron:0xbd9472,hair:0x50372a})});
export function avatarStyle(value){return value==="female"?STYLES.female:STYLES.male}
export function readAvatar(storage){try{return avatarStyle(storage.getItem(KEY)).id}catch{return "male"}}
export function saveAvatar(storage,value){if(value!=="male"&&value!=="female")return false;try{storage.setItem(KEY,value);return true}catch{return false}}

// On-chain appearance is scoped to the verified owner. Unknown is not male.
export function verifiedAvatarGender(account,character){return typeof account==="string"&&!!account&&character?.owner===account&&["male","female"].includes(character.gender)?character.gender:null;}

// Character gender is immutable within one chain/realm/account. Only a
// verified scope may reveal its avatar; an unavailable read is not a gender.
export function createSceneAvatarIdentity(){
 let key=null,gender=null;
 return (scope,character,{retainDuringCheck=false}={})=>{
  // Visual continuity only, never an account or transaction authorization.
  if(!scope&&retainDuringCheck)return gender;
  const next=scope?.account&&scope?.realm?JSON.stringify([scope.chainId??"",scope.realm,scope.account]):null;
  if(next!==key){key=next;gender=null;}
  const read=next?verifiedAvatarGender(scope.account,character):null;
  if(read&&gender&&read!==gender)console.warn("Conflicting immutable character appearance; keeping verified scene identity");
  else if(read)gender=read;
  return next?gender:null;
 };
}

export const TRAVELER_PREVIEW_STYLE=Object.freeze({id:"preview",shirt:0x8a897c,apron:0xa5a393,hair:0x59412d});
export function villageAvatarPresentation({gender,requiresCharacter,identitySettled,hasAccount,pending}){
 if(!requiresCharacter)return "local";
 if(gender)return "verified";
 return identitySettled&&(!hasAccount||pending)?"preview":"waiting";
}
