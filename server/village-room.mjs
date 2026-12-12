import {createHmac,timingSafeEqual} from "node:crypto";
import {presenceRoom} from "./village-presence.mjs";
// A server-authenticated assignment is bound to namespace, token and room count.
// No global room registry or cross-shard transaction is needed.
const signature=(secret,namespace,token,count,room)=>createHmac("sha256",secret).update(JSON.stringify(["room-v1",namespace,token,count,room])).digest("hex");
export function issueRoomTicket({secret,namespace,token,count,room}){
 return room+"."+signature(secret,namespace,token,count,room);
}
export function verifyRoomTicket(ticket,{secret,namespace,token,count}){
 if(typeof ticket!=="string"||!/^\d{1,5}\.[a-f0-9]{64}$/.test(ticket))throw Error("Invalid room ticket");
 const [raw,mac]=ticket.split("."),room=Number(raw);
 if(room<0||room>=count||!timingSafeEqual(Buffer.from(mac,"hex"),Buffer.from(signature(secret,namespace,token,count,room),"hex")))throw Error("Invalid room ticket");
 return room;
}
export function roomCandidates(token,count){
 const home=presenceRoom(token,count).room;
 return Array.from({length:Math.min(8,count)},(_,i)=>(home+i)%count);
}
