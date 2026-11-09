/** Tiny dependency-free EVM ABI support: static function arguments and word results only. */
const MASK64=(1n<<64n)-1n;
const ROT=[
  [0,36,3,41,18],[1,44,10,45,2],[62,6,43,15,61],[28,55,25,21,56],[27,20,39,8,14]
];
const RC=[
0x0000000000000001n,0x0000000000008082n,0x800000000000808an,0x8000000080008000n,
0x000000000000808bn,0x0000000080000001n,0x8000000080008081n,0x8000000000008009n,
0x000000000000008an,0x0000000000000088n,0x0000000080008009n,0x000000008000000an,
0x000000008000808bn,0x800000000000008bn,0x8000000000008089n,0x8000000000008003n,
0x8000000000008002n,0x8000000000000080n,0x000000000000800an,0x800000008000000an,
0x8000000080008081n,0x8000000000008080n,0x0000000080000001n,0x8000000080008008n
];
const rot=(v,n)=>n===0?v:((v<<BigInt(n))|(v>>BigInt(64-n)))&MASK64;
function permute(a){
  for(const rc of RC){
    const c=Array.from({length:5},(_,x)=>a[x]^a[x+5]^a[x+10]^a[x+15]^a[x+20]);
    const d=Array.from({length:5},(_,x)=>c[(x+4)%5]^rot(c[(x+1)%5],1));
    for(let i=0;i<25;i++)a[i]^=d[i%5];
    const b=Array(25).fill(0n);
    for(let x=0;x<5;x++)for(let y=0;y<5;y++)b[y+5*((2*x+3*y)%5)]=rot(a[x+5*y],ROT[x][y]);
    for(let x=0;x<5;x++)for(let y=0;y<5;y++)a[x+5*y]=b[x+5*y]^((~b[(x+1)%5+5*y]&MASK64)&b[(x+2)%5+5*y]);
    a[0]^=rc;
  }
}
export function keccak256(message){
  const bytes=new TextEncoder().encode(message);const rate=136;
  const length=Math.ceil((bytes.length+1)/rate)*rate;
  const padded=new Uint8Array(length);padded.set(bytes);padded[bytes.length]^=1;padded[length-1]^=0x80;
  const lanes=Array(25).fill(0n);
  for(let offset=0;offset<length;offset+=rate){
    for(let i=0;i<rate;i++)lanes[Math.floor(i/8)]^=BigInt(padded[offset+i])<<BigInt((i%8)*8);
    permute(lanes);
  }
  let out='';for(let i=0;i<32;i++)out+=Number((lanes[Math.floor(i/8)]>>BigInt((i%8)*8))&255n).toString(16).padStart(2,'0');
  return out;
}
const cache=new Map();
export function selector(signature){if(!cache.has(signature))cache.set(signature,keccak256(signature).slice(0,8));return cache.get(signature)}
export function encode(signature,args=[]){
  const typeString=signature.slice(signature.indexOf('(')+1,signature.lastIndexOf(')'));
  const types=typeString?typeString.split(','):[];
  if(types.length!==args.length)throw new Error('Argument count mismatch');
  const payload=types.map((type,i)=>{
    const value=args[i];if(type==='address'){
      if(typeof value!=='string'||!/^0x[0-9a-fA-F]{40}$/.test(value))throw new Error('Invalid EVM address');
      return value.slice(2).toLowerCase().padStart(64,'0');
    }
    if(type==='bool')return (value?1n:0n).toString(16).padStart(64,'0');
    if(/^uint(8|16|32|64|128|256)?$/.test(type)){
      const v=BigInt(value);const bits=type==='uint'?256:Number(type.slice(4));
      if(v<0n||v>=(1n<<BigInt(bits)))throw new Error('Unsigned integer out of range');
      return v.toString(16).padStart(64,'0');
    }
    throw new Error('Unsupported ABI type '+type);
  }).join('');
  return '0x'+selector(signature)+payload;
}
export function decodeWords(hex){
  if(typeof hex!=='string'||!/^0x([0-9a-fA-F]{64})*$/.test(hex))throw new Error('Invalid ABI response');
  return (hex.slice(2).match(/.{64}/g)||[]).map(word=>BigInt('0x'+word));
}
