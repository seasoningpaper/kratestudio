import {fileURLToPath} from 'node:url';

export const editorOutput = new URL('../dist-editor/', import.meta.url);
export const editorOutputPath = fileURLToPath(editorOutput);
