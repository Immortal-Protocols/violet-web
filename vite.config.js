import { resolve } from 'node:path';
export default { server: { hmr: { overlay: false } }, build: { rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), laser: resolve(import.meta.dirname, 'laser/index.html') } } } };
