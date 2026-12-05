// Narrow compatibility adapter for the SDK's Node randomFillSync import.
// Web Crypto supplies cryptographically secure randomness; never fall back to Math.random.
export function randomFillSync(array){
 if(!(array instanceof Uint8Array))throw new TypeError("Expected Uint8Array");
 if(!globalThis.crypto?.getRandomValues)throw Error("Secure browser randomness unavailable");
 for(let offset=0;offset<array.length;offset+=65536)globalThis.crypto.getRandomValues(array.subarray(offset,offset+65536));
 return array;
}
export default Object.freeze({randomFillSync});
