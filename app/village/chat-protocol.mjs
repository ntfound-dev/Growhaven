// Shared wire validation. Chat is transient, plain text, and room-local.
export const CHAT_MAX=100,CHAT_TTL=12000;
export function chatText(value){
 if(typeof value!=="string")return null;
 const text=value.normalize("NFC").trim().replace(/\s+/gu," ");
 if(!text||Array.from(text).length>CHAT_MAX||/[\p{Cc}\p{Cf}]/u.test(text))return null;
 return text;
}
export function validChatAuthor(value){
 return Array.isArray(value)&&value.length===2&&Number.isSafeInteger(value[0])&&value[0]>=1&&value[0]<=1000000000&&typeof value[1]==="string"&&/^[A-Za-z0-9_]{3,20}$/.test(value[1]);
}
export function validChat(value){
 return Array.isArray(value)&&[2,3].includes(value.length)&&Number.isSafeInteger(value[0])&&value[0]>0&&chatText(value[1])===value[1]&&(value.length===2||validChatAuthor(value[2]));
}
// Existing chain ordinals are unique within their realm, not across deployments.
export function characterPlayerId(realm,id){
 if(!["v012","v013","v015"].includes(realm)||!Number.isSafeInteger(id)||id<1||id>1000000000)return null;
 return realm+":GH-"+id;
}
