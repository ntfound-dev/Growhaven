// Shared wire validation. Chat is transient, plain text, and room-local.
export const CHAT_MAX=100,CHAT_TTL=12000;
export function chatText(value){
 if(typeof value!=="string")return null;
 const text=value.normalize("NFC").trim().replace(/\s+/gu," ");
 if(!text||Array.from(text).length>CHAT_MAX||/[\p{Cc}\p{Cf}]/u.test(text))return null;
 return text;
}
export function validChat(value){
 return Array.isArray(value)&&value.length===2&&Number.isSafeInteger(value[0])&&value[0]>0&&chatText(value[1])===value[1];
}
// Existing chain ordinals are unique within their realm, not across deployments.
export function characterPlayerId(realm,id){
 if(!["v012","v013","v015"].includes(realm)||!Number.isSafeInteger(id)||id<1||id>1000000000)return null;
 return realm+":GH-"+id;
}
