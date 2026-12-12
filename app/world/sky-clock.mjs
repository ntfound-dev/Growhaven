// Visual time follows the device's local clock; never use it for contract logic.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
export function localHour(date=new Date()){return date.getHours()+date.getMinutes()/60+date.getSeconds()/3600;}
const phases=[
 {hour:0,zenith:0x10233f,horizon:0x34445d,ground:0x253943,sun:0,ambient:1.05,tint:0xa5bde8},
 {hour:5,zenith:0x253b63,horizon:0x906e82,ground:0x5f655f,sun:.12,ambient:1.12,tint:0xb9b9ec},
 {hour:5.5,zenith:0x545e8c,horizon:0xf39b85,ground:0x827677,sun:.56,ambient:1.17,tint:0xffb08d},
 {hour:6,zenith:0x7197be,horizon:0xffc385,ground:0x9ba784,sun:1.35,ambient:1.22,tint:0xffce99},
 {hour:8,zenith:0x68abd7,horizon:0xddebdc,ground:0xa5bc94,sun:2.55,ambient:1.85,tint:0xffeed6},
 {hour:16,zenith:0x70aed5,horizon:0xe7ebd7,ground:0xb0bd91,sun:2.55,ambient:1.85,tint:0xffebd0},
 {hour:17.25,zenith:0x779ecb,horizon:0xffd49b,ground:0xb69b69,sun:1.96,ambient:1.56,tint:0xffcd94},
 {hour:18,zenith:0x776eaa,horizon:0xffaf72,ground:0x938d76,sun:1.20,ambient:1.18,tint:0xffbb80},
 {hour:19,zenith:0x243353,horizon:0x64546f,ground:0x435060,sun:.12,ambient:1.08,tint:0xb6b8e8},
 {hour:21,zenith:0x10233f,horizon:0x34445d,ground:0x253943,sun:0,ambient:1.05,tint:0xa5bde8},
 {hour:24,zenith:0x10233f,horizon:0x34445d,ground:0x253943,sun:0,ambient:1.05,tint:0xa5bde8}
];
export function moonDirection(arc){const y=-Math.sin(arc)*.34,a=-Math.PI/2-Math.cos(arc)*.65,r=Math.sqrt(1-y*y);return [Math.cos(a)*r,y,Math.sin(a)*r];}
export function skyClock(hour){
 const h=((hour%24)+24)%24;const i=phases.findIndex(p=>p.hour>h),a=phases[i-1],b=phases[i],blend=smooth((h-a.hour)/(b.hour-a.hour));
 const arc=(h-6)*Math.PI/12,sy=Math.sin(arc),az=arc-Math.PI/2;
 // A low stylized solar arc keeps the celestial body within the scenery view.
 const y=sy*.69,len=Math.sqrt(1-y*y),sunDirection=[Math.cos(az)*len,y,Math.sin(az)*len];
 const night=1-smooth((h-5)/2)*smooth((19-h)/2);
 const phase=h>=5&&h<7?"sunrise":h>=7&&h<17?"day":h>=17&&h<19?"sunset":"night";
 return {hour:h,phase,a,b,blend,sunDirection,moonDirection:moonDirection(arc),daylight:1-night,night,sun:mix(a.sun,b.sun,blend),ambient:mix(a.ambient,b.ambient,blend)};
}
// Deterministic shared visual weather. No location API, no network reads,
// no gameplay effects. One epoch slot is the same after reload or travel.
export const WEATHER_SLOT_MS=20*60*1000;
export function weatherAt(ms){
 const slot=Math.floor(ms/WEATHER_SLOT_MS);
 let n=slot>>>0;n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);n=(n^(n>>>16))>>>0;
 const sample=n/4294967296,target=sample<.075?1:sample<.26?.58:0;
 const elapsed=ms-slot*WEATHER_SLOT_MS,fade=smooth(elapsed/45000)*smooth((WEATHER_SLOT_MS-elapsed)/45000);
 return {kind:target===1?"heavyRain":target?"rain":"clear",strength:target*fade};
}
