import {Buffer} from 'buffer';
// Some Gno SDK dependencies use Node's Buffer in browser transaction encoding.
if(typeof globalThis.Buffer==='undefined')globalThis.Buffer=Buffer;
