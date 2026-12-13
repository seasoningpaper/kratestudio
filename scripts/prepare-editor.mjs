import {cp, rm} from 'node:fs/promises';
import {editorOutput} from './editor-output.mjs';

await rm(editorOutput, {recursive: true, force: true});
const source = new URL('../apps/maker/editor/', import.meta.url);
await cp(source, editorOutput, {recursive: true});
