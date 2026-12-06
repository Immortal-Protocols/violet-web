import { resolve } from 'node:path';
export default { server: { host: true, hmr: { overlay: false }, allowedHosts: ['.trycloudflare.com'] }, build: { rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), laser: resolve(import.meta.dirname, 'laser/index.html'), missions: resolve(import.meta.dirname, 'missions/index.html') } } } };
