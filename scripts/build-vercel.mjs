import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from 'esbuild';
import { assetPath } from './asset-path.mjs';
import { renderVercelConfig } from './vercel-routes.mjs';

const dist = 'dist';
const baseline = JSON.parse(await readFile('vercel/baseline.json', 'utf8'));
const localAssets = JSON.parse(await readFile('vercel/local-assets.json', 'utf8'));
if (await readFile('vercel.json', 'utf8') !== renderVercelConfig(baseline, localAssets)) {
  throw new Error('vercel.json disagrees with the frozen route manifest');
}

const rootFiles = [
  'creator.css', 'creator-dashboard.mjs', 'creator-weather.mjs', 'login.css',
  'creator-workspace.js', 'community-comic.css', 'works-pop.css', 'works-pop.js', 'mouse-rate.css',
  'mouse-rate.js', 'mouse-rate-core.mjs', 'keyboard.css', 'keyboard.js', 'keyboard-core.mjs',
  'page-pattern.css', 'home-news.css', 'home-intro.js', 'home-mascot.css', 'home-mascot.js',
  'chat.css', 'chat-math.mjs', 'chat-math-worker.js', 'chat-programming.mjs', 'chat-render.mjs',
  'chat-keyboard.mjs', 'chat.js', 'chat-core.mjs', 'chat-local.mjs', 'chat-assistant.mjs',
  'chat-guides.mjs', 'chat-intents.mjs', 'chat-context.mjs', 'chat-calculator.mjs', 'chat-support.mjs',
  'chat-life.mjs', 'chat-knowledge.mjs', 'chat-fresh.mjs', 'chat-live-server.mjs', 'chat-summary.mjs',
  'chat-search.mjs', 'chat-sources.mjs', 'chat-privacy.js', 'chat-memory.mjs', 'news-public.mjs',
  'news-clock.mjs', 'news.css', 'news.js', 'news-core.mjs', 'bus.css',
  'bus.js', 'bus-core.mjs', 'bus-audio.mjs', 'bus-noise-worklet.js', 'qr-license.txt',
  'qr.css', 'qr.js', 'site.css', 'site.js', 'tools.css',
  'tools.js', 'tools-core.mjs', 'tools-extra.js', 'tools-extra.css', 'tools-extra-core.mjs',
  'weather.js', 'weather.css', 'weather-core.mjs', 'weather-data.mjs', 'weather-location.mjs',
];
const portal = 'apps/portal';
const piano = 'tools/piano';
const pianoFiles = ['piano-instruments.mjs', 'piano-audio.mjs', 'piano-mapping.mjs', 'piano-midi.mjs', 'piano.css', 'piano.js'];
const sharedDirectories = ['fonts', 'geo', 'images', 'examples'];
const makerRuntime = 'apps/maker/runtime';
const editor = join(dist, 'maker/04012r4/local');
const excluded = new Set([...baseline.excluded, ...Object.keys(baseline.aliases), ...Object.keys(localAssets.optimized)]);

async function checksum(path) {
  return createHash('sha256').update(await readFile(path)).digest('hex').slice(0, 12);
}

const [mascot, mascotStyle, keyboard, keyboardStyle] = await Promise.all(
  ['home-mascot.js', 'home-mascot.css', 'keyboard.js', 'keyboard.css'].map(file => checksum(join(portal, file))),
);
function addMascot(html) {
  return html
    .replace('src="/keyboard.js"', 'src="/keyboard.js?v=' + keyboard + '"')
    .replace('href="/keyboard.css"', 'href="/keyboard.css?v=' + keyboardStyle + '"')
    .replace('</head>', '<link rel="stylesheet" href="/home-mascot.css?v=' + mascotStyle + '"></head>')
    .replace('</body>', '<script src="/home-mascot.js?v=' + mascot + '" defer></script></body>');
}

const pages = JSON.parse(await readFile('apps/portal/pages.json', 'utf8'));
for (const path of Object.keys(pages)) {
  if (!['/tools/qr-code/embed/', '/creators/'].includes(path)) pages[path] = addMascot(pages[path]);
}
for (const name of ['merge', 'window-room', 'star-letter']) {
  pages['/games/' + name + '/'] = await readFile(join('games', name, 'index.html'), 'utf8');
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await Promise.all(rootFiles.map(file => cp(join(portal, file), join(dist, file))));
await Promise.all(sharedDirectories.map(directory => cp(join(portal, directory), join(dist, directory), {
  recursive: true, filter: file => !excluded.has('/' + assetPath(portal, file)),
})));
await cp('games', join(dist, 'games'), {
  recursive: true,
  filter: file => !file.endsWith('.test.mjs') && !excluded.has('/games/' + assetPath('games', file)),
});
await Promise.all(pianoFiles.map(file => cp(join(piano, file), join(dist, file))));
await cp('public/audio', join(dist, 'audio'), { recursive: true });
await cp('apps/maker/brand', join(dist, 'brand'), { recursive: true });
await cp(makerRuntime, editor, {
  recursive: true,
  filter: file => {
    const relative = assetPath(makerRuntime, file);
    return !['server', '.openai'].includes(relative.split('/')[0]) &&
      !excluded.has('/maker/04012r4/local/' + relative);
  },
});
for (const [path, html] of Object.entries(pages)) {
  const directory = join(dist, path);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, 'index.html'), html);
}

await cp('apps/maker/editor/assets/classroom.webp', join(editor, 'assets/classroom.webp'));
const editorIndex = join(editor, 'index.html');
const editorHtml = await readFile(editorIndex, 'utf8');
await writeFile(editorIndex, addMascot(editorHtml.replace('<head>', '<head><base href="/maker/04012r4/local/">')));

await build({
  entryPoints: ['apps/portal/qr-core.mjs'], bundle: true, format: 'esm',
  platform: 'browser', minify: true, outfile: join(dist, 'qr-core.bundle.mjs'),
});
const qr = join(dist, 'qr.js');
await writeFile(qr, (await readFile(qr, 'utf8')).replace("'./qr-core.mjs'", "'./qr-core.bundle.mjs'"));
await writeFile(join(dist, '404.html'), pages['/status/']
  .replace('<span aria-current="page">功能開放狀態</span>', '<span aria-current="page">找不到頁面</span>')
  .replace('功能開放狀態 | Krate Studio', '找不到頁面 | Krate Studio')
  .replace('<h1 class="page-title">功能開放狀態</h1>', '<h1 class="page-title">找不到這個頁面</h1>'));
console.log('Vercel static output: ' + Object.keys(pages).length + ' pages plus Maker, no embedded Worker');
