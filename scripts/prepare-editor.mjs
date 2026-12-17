import {cp, rm} from 'node:fs/promises';
import {editorOutput} from './editor-output.mjs';

await rm(editorOutput, {recursive: true, force: true});
const source = new URL('../apps/maker/editor/', import.meta.url);
await cp(source, editorOutput, {recursive: true});
await cp(new URL('../apps/maker/brand/', import.meta.url), new URL('assets/brand/', editorOutput), {recursive: true});
await cp(new URL('../apps/maker/runtime/player.css', import.meta.url), new URL('player.css', editorOutput));
