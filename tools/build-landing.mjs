import { cp, rm } from 'node:fs/promises';
const source = new URL('../landing/', import.meta.url);
const target = new URL('../dist/', import.meta.url);
await rm(target, {recursive: true, force: true});
await cp(source, target, {recursive: true});
console.log('Built Andy Horn’s static landing page in dist/.');
