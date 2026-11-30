export const CROPS=Object.freeze({"wheat":{"id":"wheat","name":"Wheat","seedPrice":4,"sellPrice":6,"growMs":45000,"yieldCount":2,"color":"#d8ba64","seedKey":"seeds"},"tomato":{"id":"tomato","name":"Tomato","seedPrice":6,"sellPrice":5,"growMs":60000,"yieldCount":3,"color":"#d95b43","seedKey":"tomatoSeeds"},"cabbage":{"id":"cabbage","name":"Cabbage","seedPrice":5,"sellPrice":8,"growMs":55000,"yieldCount":2,"color":"#82ac5d","seedKey":"cabbageSeeds"},"carrot":{"id":"carrot","name":"Carrot","seedPrice":5,"sellPrice":5,"growMs":40000,"yieldCount":3,"color":"#e89b42","seedKey":"carrotSeeds"},"lettuce":{"id":"lettuce","name":"Lettuce","seedPrice":4,"sellPrice":5,"growMs":35000,"yieldCount":2,"color":"#a1c76b","seedKey":"lettuceSeeds"},"corn":{"id":"corn","name":"Corn","seedPrice":7,"sellPrice":7,"growMs":70000,"yieldCount":3,"color":"#e6c45a","seedKey":"cornSeeds"},"pepper":{"id":"pepper","name":"Bell pepper","seedPrice":6,"sellPrice":7,"growMs":60000,"yieldCount":2,"color":"#ca5240","seedKey":"pepperSeeds"},"pumpkin":{"id":"pumpkin","name":"Pumpkin","seedPrice":8,"sellPrice":11,"growMs":80000,"yieldCount":2,"color":"#dd8736","seedKey":"pumpkinSeeds"}});
export const CROP_IDS=Object.keys(CROPS),VEGETABLES=CROP_IDS.filter(k=>k!=="wheat");
export const STORAGE_ITEMS=["wheat","seeds","milk","eggs",...VEGETABLES,...VEGETABLES.map(k=>CROPS[k].seedKey)];
export const isSeed=k=>CROP_IDS.some(id=>CROPS[id].seedKey===k);
export const cropOf=id=>Object.hasOwn(CROPS,id)?CROPS[id]:CROPS.wheat;
export const plotCrop=p=>cropOf(p?.crop);
export const totalSeeds=s=>CROP_IDS.reduce((n,k)=>n+(s[CROPS[k].seedKey]??0),0);
export const cropCount=s=>CROP_IDS.reduce((n,k)=>n+(s[k]??0),0);
export const labelItem=k=>isSeed(k)?CROP_IDS.map(id=>CROPS[id]).find(c=>c.seedKey===k).name+" seeds":Object.hasOwn(CROPS,k)?CROPS[k].name:k[0].toUpperCase()+k.slice(1);
export const emptyVegetables=()=>Object.fromEntries(VEGETABLES.flatMap(k=>[[k,0],[CROPS[k].seedKey,0]]));
export function normalizeVegetables(s){for(const k of Object.keys(emptyVegetables())){s[k]=Number.isSafeInteger(s[k])&&s[k]>=0?s[k]:0;s.storage[k]=Number.isSafeInteger(s.storage[k])&&s.storage[k]>=0?s.storage[k]:0}return s}
