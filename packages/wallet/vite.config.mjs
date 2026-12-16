import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({
 server:{fs:{allow:[resolve(import.meta.dirname,'../..')]}},
 build:{outDir:'dist',emptyOutDir:true,lib:{entry:resolve(import.meta.dirname,'appkit/entry.mjs'),formats:['es'],fileName:()=> 'appkit-wallet.mjs'},rollupOptions:{output:{inlineDynamicImports:true}}}
});
