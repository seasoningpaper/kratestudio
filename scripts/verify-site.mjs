import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { createLocalServer } from './serve-local.mjs';
import { articleId, articleTitle, upstreamFixture } from './verify-fixtures.mjs';
import { renderVercelConfig } from './vercel-routes.mjs';

const readJson = async path => JSON.parse(await readFile(path, 'utf8'));
const frozen = await readJson('vercel/baseline.json');
const localAssets = await readJson('vercel/local-assets.json');
const media = await readJson('games/star-letter/media-manifest.json');
const baseline = process.env.KRATE_BASELINE;
const directory = baseline ? join(baseline, 'baseline-dist') : 'dist';
const configuration = baseline ? join(baseline, 'baseline-vercel.json') : 'vercel.json';
const production = process.argv[2] ? new URL(process.argv[2]).origin : null;
assert.equal(await readFile('vercel.json', 'utf8'), renderVercelConfig(frozen, localAssets));
const networkFetch = globalThis.fetch;
let server;
let origin = production;
if (!production) {
  globalThis.fetch = upstreamFixture;
  server = await createLocalServer({ directory, configuration });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
}
async function request(path, status = 200, init = {}) {
  const result = await networkFetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(35_000), ...init });
  assert.equal(result.status, status, path);
  return result;
}
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const bytes = async response => Buffer.from(await response.arrayBuffer());
async function batch(values, check, concurrency = 8) {
  for (let index = 0; index < values.length; index += concurrency) {
    await Promise.all(values.slice(index, index + concurrency).map(check));
  }
}
async function staticTrace() {
  const files = await readdir(directory, { recursive: true, withFileTypes: true });
  const paths = new Set(files.filter(file => file.isFile()).map(file => '/' +
    join(file.parentPath, file.name).slice(directory.length + 1).replaceAll('\\', '/')));
  const references = new Map();
  const inputs = /\.(?:html|[cm]?js|jsx|ts|css|json|py)$/i;
  // Read source and built files. Resolve literal URLs in output files against their served location.
  const patterns = /(?:["'`]|url\(\s*)(\.{0,2}\/?[\w@][\w@. /%+()~-]*\.(?:m?js|css|json|html|png|jpe?g|webp|svg|ogg|mp3|wav|woff2?|ttf|ico|md|txt|wasm))(?:[?#][^"'`\s)]*)?/gi;
  function collect(name, text, base) {
    for (const match of text.matchAll(patterns)) {
      const candidate = new URL(match[1], 'https://site.invalid' + base).pathname;
      if (!paths.has(candidate) && !Object.hasOwn(frozen.aliases, candidate)) continue;
      if (!references.has(candidate)) references.set(candidate, new Set());
      references.get(candidate).add(name);
    }
  }
  for (const path of paths) {
    if (inputs.test(path)) collect(path, await readFile(join(directory, path), 'utf8'), path);
  }
  const sourceFiles = new Set(execFileSync('git', ['ls-files', '-z']).toString('utf8').split('\0').filter(Boolean));
  let scannedSources = 0;
  for (const file of sourceFiles) {
    if (!inputs.test(file) || !/^(apps|tools|games|scripts|api|public|desktop|vercel)[/]|^vercel\.json$/.test(file)) continue;
    let text;
    try { text = await readFile(file, 'utf8'); } catch (error) { if (error.code === 'ENOENT') continue; throw error; }
    scannedSources++;
    const base = file.replace(/^apps\/portal\//, '').replace(/^apps\/maker\/runtime\//, 'maker/04012r4/local/').replace(/^public\//, '');
    collect(file, text, '/' + base);
  }
  return { paths, references, scannedSources };
}

async function verifyRoutes(paths) {
  const aliases = Object.entries(frozen.aliases);
  const known = new Map();
  await batch(aliases, async ([path, dest]) => {
    const canonical = baseline ? dest : localAssets.optimized[dest] ?? dest;
    assert.ok(paths.has(canonical), canonical);
    const response = await request(path);
    const expectedMime = path.startsWith('/audio/gm-sgm/') ? 'audio/ogg' :
      (canonical === dest ? null : 'image/webp');
    if (expectedMime) assert.equal(response.headers.get('content-type')?.split(';')[0], expectedMime, path);
    if (!known.has(canonical)) known.set(canonical, readFile(join(directory, canonical)).then(hash));
    assert.equal(hash(await bytes(response)), await known.get(canonical), path);
  });
  for (const path of frozen.excluded) await request(path, 404);
  for (const path of frozen.legacyOnly) assert.equal(hash(await bytes(await request(path))), frozen.sha256[path], path);
  if (!baseline) {
    await batch(Object.entries(media), async ([path, expected]) => {
      const canonical = '/games/star-letter' + path;
      for (const url of [canonical, path]) {
        const response = await request(url);
        const mime = response.headers.get('content-type')?.split(';')[0];
        // Vercel and the original media host use equivalent WAV MIME labels.
        assert.equal(mime === 'audio/wave' ? 'audio/wav' : mime, expected.type, url);
        assert.equal(hash(await bytes(response)), expected.sha256, url);
      }
    });
    await batch(Object.entries(localAssets.optimized), async ([legacy, canonical]) => {
      assert.ok(!paths.has(legacy) && paths.has(canonical), legacy);
      const response = await request(legacy);
      assert.equal(response.headers.get('content-type')?.split(';')[0], extname(canonical) === '.woff2' ? 'font/woff2' : 'image/webp');
      assert.equal(hash(await bytes(response)), hash(await readFile(join(directory, canonical))), legacy);
    });
    const pianoFiles = [...paths].filter(path => /^\/audio\/(gm-sgm|piano-sgm)\//.test(path));
    assert.equal(pianoFiles.length, 1263);
    assert.equal(pianoFiles.filter(path => path.endsWith('.ogg')).length, 1216);
    assert.equal(pianoFiles.filter(path => path.endsWith('.mp3')).length, 45);
    if (!production) await batch(pianoFiles, async path => assert.equal(
      hash(await readFile(join(directory, path))), frozen.sha256[path], path,
    ));
    assert.ok(![...paths].some(path => path.endsWith('.test.mjs') || path.startsWith('/server/')));
  }
  for (const [path, status, target] of [
    ['/maker/04012r4', 302, '/maker/'],
    ['/maker/04012r4/', 302, '/maker/'],
    ['/maker/04012r4/local', 308, '/maker/04012r4/local/'],
    ['/maker/04012r4/user/projects/private/', 302, '/login/'],
    ['/live-news/839812?page=2', 308, '/live-news/839812/?page=2'],
    ...frozen.pages.filter(path => path !== '/').map(path => [path.slice(0, -1) + '?sample=1', 308, path + '?sample=1']),
  ]) {
    const location = new URL((await request(path, status)).headers.get('location'), origin);
    assert.equal(location.pathname + location.search, target);
  }
  console.log(aliases.length + ' legacy aliases and public redirects verified');
}

async function verifyApi(page) {
  const results = await page.evaluate(async id => {
    const paths = [
      ['/api/time', 'serverNow'], ['/api/news?refresh=1', 'items'],
      ['/api/news/article/' + id, 'title'], ['/api/weather', 'stations'],
      ['/api/weather/warnings', 'warnings'], ['/api/chat/live?kind=earthquake', 'references'],
      ['/api/chat/public-search', 'content', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: '桃園景點' }) }],
    ];
    return await Promise.all(paths.map(async ([path, field, init]) => {
      const response = await fetch(path, init);
      return [path, response.status, (await response.json())[field]];
    }));
  }, production ? '839812' : articleId);
  for (const [path, status, value] of results) {
    assert.equal(status, 200, path);
    assert.ok(value, path);
  }
  if (!production) assert.equal(results[2][2], articleTitle);
  for (const path of ['/api/router', '/api/router.js', '/api/weather']) {
    await request(path + '?__krate_route=time', 400);
    await request(path + '?%5f%5fkrate_route=time&__krate_route=weather', 400);
  }
  for (const path of ['projects','assets','login','releases','admin/home','chat','router']) await request('/api/' + path, 404);
}
const trace = { requests: {}, errors: [], scenarios: [] };
let browser;
try {
  const { paths, references, scannedSources } = await staticTrace();
  if (!baseline) await verifyRoutes(paths);
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    headless: true, args: ['--no-sandbox'],
  });
  const context = await browser.newContext({ ignoreHTTPSErrors: true, serviceWorkers: 'block' });
  if (!production) {
    await context.route('https://api.open-meteo.com/v1/forecast?*', route => route.fulfill({
      json: {current: {temperature_2m: 22, weather_code: 0}},
      headers: { 'Access-Control-Allow-Origin': '*' },
    }));
    await context.route(/^https:\/\/(get\.geojs\.io|ipapi\.co|ipwho\.is)\//, async route => {
      await route.fulfill({
        json: {success:true, country:'Taiwan', country_code:'TW', city:'Taoyuan', region:'Taoyuan', latitude:24.99, longitude:121.30},
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    });
  }
  if (baseline) {
    await context.route(frozen.mediaOrigin + '/**', async route => {
      const path = new URL(route.request().url()).pathname;
      await route.fulfill({
        body: await readFile(join('games/star-letter', path)),
        contentType: media[path].type, headers: { 'Access-Control-Allow-Origin': '*' },
      });
    });
  }
  async function visit(path, exercise) {
    const page = await context.newPage();
    const requests = new Set();
    trace.requests[path] = requests;
    page.on('request', request => requests.add(request.url()));
    page.on('response', response => {
      if (response.status() >= 400 && !(path === '/api/' && response.url().includes('__krate_route'))) {
        trace.errors.push([path, response.status(), response.url()]);
      }
    });
    page.on('pageerror', error => trace.errors.push([path, 'uncaught', error.message]));
    page.on('console', message => {
      if (message.type() === 'error') trace.errors.push([path, 'console', message.text()]);
    });
    try {
      const response = await page.goto(origin + path, { waitUntil: 'load' });
      assert.equal(response.status(), 200, path);
      if (exercise) await exercise(page);
      await page.waitForLoadState('networkidle', { timeout: 10_000 });
    } finally {
      await page.close();
    }
    trace.scenarios.push(path);
  }
  const interactive = new Map([
    ['/games/window-room/', page => page.locator('#game canvas').waitFor({ state: 'attached' })],
    ['/games/merge/', async page => {
      await page.locator('#board').waitFor({ state: 'visible' });
      await page.locator('#primary').click();
      await page.locator('#overlay').waitFor({state: 'hidden'});
      await page.locator('#board').press('Space');
    }],
    ['/games/star-letter/', async page => {
      await page.locator('#continue-btn:disabled').waitFor({ state: 'visible' });
      await page.locator('#new-btn').click();
      await page.locator('body[data-phase="story"]').waitFor({ state: 'attached' });
      await page.waitForFunction(() => [...document.querySelectorAll('#background,#cast img')].filter(img => img.complete && img.naturalWidth).length >= 3);
    }],
    ['/maker/04012r4/local/', page => page.locator('#brandHome').waitFor({ state: 'attached' })],
    ['/tools/piano/', async page => {
      await page.locator('[data-piano-toolbar-instrument]').click();
      await page.locator('[data-setting="instrumentMode"][data-value="manual"]').click();
      const loaded = page.waitForResponse(res => /\/audio\/gm-sgm\/24\//.test(res.url()) && res.ok());
      await page.locator('[data-program="24"]').click();
      await loaded;
      await page.locator('[data-piano-toolbar-instrument][aria-busy="false"]').waitFor({state:'attached'});
    }],
  ]);
  for (const [path, exercise] of interactive) await visit(path, exercise);
  await batch(frozen.pages.filter(path => !interactive.has(path)), path => visit(path), 3);
  await visit('/live-news/' + (production ? '839812' : articleId) + '/');
  await visit('/features-0409.html');
  await visit('/maker/04012r4/');
  if (!baseline) {
    const page = await context.newPage();
    await page.goto(origin + '/');
    await verifyApi(page);
    await page.close();
  }
  const urlPaths = new Set(Object.values(trace.requests).flatMap(urls => [...urls]).map(url => new URL(url).pathname));
  for (const path of frozen.excluded) {
    assert.ok(!urlPaths.has(path), path + ' was requested in Chromium');
    assert.ok(!references.has(path), path + ' was found in served references');
  }
  if (!baseline) assert.ok(!Object.values(trace.requests).some(urls =>
    [...urls].some(url => url.startsWith(frozen.mediaOrigin))), 'Star Letter still contacts Sites media');
  trace.static = { files: paths.size, scannedSources, references: Object.fromEntries([...references].map(([path, refs]) => [path, [...refs].sort()])) };
  if (!baseline) assert.deepEqual(trace.errors, [], 'Browser errors');
} finally {
  if (process.env.KRATE_TRACE) await writeFile(process.env.KRATE_TRACE, JSON.stringify(trace, (_, value) => value instanceof Set ? [...value].sort() : value, 2));
  await browser?.close();
  server?.closeAllConnections();
  server?.close();
  globalThis.fetch = networkFetch;
}
console.log('Chromium: ' + trace.scenarios.length + ' page scenarios, ' +
  Object.values(trace.requests).reduce((n, urls) => n + urls.size, 0) + ' request observations, ' + trace.errors.length + ' errors');
