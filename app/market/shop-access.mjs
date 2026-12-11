import {rect} from "../world/rooms.mjs";

export function shopBounds(s){return rect(s.x,s.z,s.w,s.d)}
export function shopFront(s){return {x:s.x,z:s.z-s.d/2-.75}}
export function nearShop(s,x,z){const f=shopFront(s);return z<=s.z-s.d/2&&Math.hypot(x-f.x,z-f.z)<=1.55}
