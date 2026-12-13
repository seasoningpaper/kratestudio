import {editorOutput} from './editor-output.mjs';
import {fileURLToPath} from 'node:url';
import{build}from'esbuild';
const requested=process.argv.slice(2);if(requested.some(entry=>!['workspace','player'].includes(entry)))throw Error('Unknown bundle entry');
for(const entry of (requested.length?requested:['workspace','player']))await build({entryPoints:['apps/maker/src/'+entry+'.jsx'],bundle:true,minify:true,format:'iife',outfile:fileURLToPath(new URL(entry+'.js',editorOutput))});
