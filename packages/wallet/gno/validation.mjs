// Connection-only port of ntfound-dev/appkit-adapter-gno@73d358b72742596992c133e4cfbf863c853af4ca.
// Growhaven retains its own authenticated player, transaction and gameplay session APIs.
// Gno account addresses use a 20-byte payload and the original Bech32 checksum.
const alphabet = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const generators = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
export function isGnoAddress(address) {
  if (typeof address !== 'string' || !/^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(address)) return false;
  const words = [...address.slice(2)].map(c => alphabet.indexOf(c));
  if (words.includes(-1)) return false;
  let checksum = 1;
  for (const word of [3, 0, 7, ...words]) {
    const top = checksum >>> 25;
    checksum = ((checksum & 0x1ffffff) << 5) ^ word;
    for (let i=0;i<5;i++) if ((top >>> i) & 1) checksum ^= generators[i];
  }
  return checksum === 1;
}
export function isSuccess(response) {
  return response?.code === 0 && response.status === 'success';
}
export function formatGnot(coins) {
  if (typeof coins !== 'string') throw new Error('Invalid wallet balance response');
  const entries = coins.trim() ? coins.split(',').map(v=>v.trim()) : [];
  if (entries.some(v=>!/^\d+[a-zA-Z][a-zA-Z0-9/:._-]*$/.test(v))) throw new Error('Invalid wallet balance response');
  const matching = entries.filter(v=>/^\d+ugnot$/.test(v));
  if (matching.length > 1) throw new Error('Duplicate ugnot balance');
  const digits = BigInt(matching[0]?.slice(0,-5) || '0').toString().padStart(7,'0');
  return digits.slice(0,-6)+'.'+digits.slice(-6);
}
