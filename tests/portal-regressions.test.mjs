import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {createRequestHandler} from '../scripts/serve-local.mjs';
const dispatch = await createRequestHandler();
import {createArticleService, newsMetadata} from '../apps/portal/news-server.mjs';
import * as tools from '../apps/portal/tools-core.mjs';
import * as extra from '../apps/portal/tools-extra-core.mjs';

const pages = JSON.parse(await readFile('apps/portal/pages.json', 'utf8'));
const origin = 'https://example.test';
const request = (path, options) => dispatch(new Request(origin + path, options));

async function windowFor(t, path, file, setup) {
  const {window} = new JSDOM(pages[path], {
    url: origin + path, runScripts: 'outside-only', pretendToBeVisual: true,
  });
  t.after(() => window.close());
  setup(window);
  window.eval((await readFile('apps/portal/' + file, 'utf8')).replace(/^import.*\n/gm, ''));
  return window;
}

test('optimized image HEAD and legacy URL use the same WebP content type', async () => {
  for (const extension of ['webp','png']) {
    const response = await request('/images/comic-street-068r3.' + extension, {method:'HEAD'});
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'image/webp');
    assert.equal((await response.arrayBuffer()).byteLength, 0);
  }
});

test('old editor document URLs still deliver identical HTML', async () => {
  const expected = await (await request('/maker/04012r4/local/features-04010.html')).text();
  assert.match(expected, /Koi Maker/);
  for (const path of ['/features-0409.html', '/maker/04012r4/local/features-0409.html']) {
    const response = await request(path);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), expected);
  }
});

test('news reading links normalize the slash without dropping query parameters', async () => {
  const response = await request('/live-news/834142?page=2&view=list');
  assert.equal(response.status, 308);
  assert.equal(new URL(response.headers.get('location'), origin).href, origin + '/live-news/834142/?page=2&view=list');
  assert.equal((await request('/live-news/834142/', {method: 'HEAD'})).status, 200);
});

test('direct article links can read archival news outside the feed window', async () => {
  const now = Date.parse('2026-11-23T00:00:00Z');
  const url = 'https://news.pts.org.tw/article/834142';
  const html = '<meta property="og:title" content="歷史新聞"><meta property="article:published_time" content="2026-10-26T09:00:00+08:00">';
  assert.equal(newsMetadata(html, url, now), null);
  const service = createArticleService({
    clock: () => now,
    fetcher: async requested => {
      assert.equal(requested, url);
      return new Response(html);
    },
  });
  const response = await service(new Request(origin + '/api/news/article/834142'));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).title, '歷史新聞');
});

test('pending artwork arrow returns after a hidden document becomes visible', async t => {
  let hidden = false, next = 0;
  const timers = new Map();
  const window = await windowFor(t, '/works/', 'works-pop.js', w => {
    Object.defineProperty(w.document, 'hidden', {get: () => hidden});
    w.matchMedia = () => ({matches: false, addEventListener() {}});
    w.IntersectionObserver = class { observe() {} };
    w.setTimeout = callback => (timers.set(++next, callback), next);
    w.clearTimeout = id => timers.delete(id);
  });
  const document = window.document;
  document.querySelector('.works-pop-art > img').dispatchEvent(new window.Event('load'));
  assert.equal(timers.size, 1);
  hidden = true;
  document.dispatchEvent(new window.Event('visibilitychange'));
  assert.equal(timers.size, 0);
  hidden = false;
  document.dispatchEvent(new window.Event('visibilitychange'));
  assert.equal(timers.size, 1);
});

test('currency discards the old response after the amount or currency changes', async t => {
  const pending = [];
  const window = await windowFor(t, '/tools/currency/', 'tools.js', w => {
    Object.assign(w, tools);
    w.fetch = () => new Promise(resolve => pending.push(resolve));
  });
  const document = window.document;
  const form = document.querySelector('[data-tool-form]');
  const submit = form.querySelector('[type=submit]');
  const send = () => form.dispatchEvent(new window.Event('submit', {cancelable: true}));
  const result = document.querySelector('[data-result]');
  send();
  const target = document.getElementById('currency-to');
  target.value = 'JPY';
  target.dispatchEvent(new window.Event('input', {bubbles: true}));
  assert.equal(submit.disabled, false);
  send();

  pending[0](Response.json({rate: 1.1, date: '2026-11-20'}));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(submit.disabled, true);
  assert.doesNotMatch(result.textContent, /USD/);
  pending[1](Response.json({rate: 4.5, date: '2026-11-20'}));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(submit.disabled, false);
  assert.match(result.textContent, /JPY/);
});

test('wheel completes a turn before a page is restored from the back-forward cache', async t => {
  const window = await windowFor(t, '/tools/wheel/', 'tools-extra.js', w => {
    Object.assign(w, tools, extra);
    w.matchMedia = () => ({matches: false});
  });
  const document = window.document;
  const spin = document.querySelector('[data-wheel-spin]');
  const options = document.getElementById('wheel-options');
  spin.click();
  assert.equal(spin.disabled, true);
  window.dispatchEvent(new window.PageTransitionEvent('pagehide', {persisted: true}));
  window.dispatchEvent(new window.PageTransitionEvent('pageshow', {persisted: true}));
  assert.equal(spin.disabled, false);
  assert.equal(options.disabled, false);
  assert.match(document.querySelector('[data-result]').textContent, /這次選到/);
});
