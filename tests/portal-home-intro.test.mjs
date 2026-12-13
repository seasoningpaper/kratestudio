import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';

const pages = JSON.parse(await readFile('apps/portal/pages.json', 'utf8'));
const script = await readFile('apps/portal/home-intro.js', 'utf8');

function setup({ready = false, fontApi = true, fontFaces = false, reduced = false, seen = false, referrer} = {}) {
  const {window} = new JSDOM(pages['/'], {runScripts:'outside-only', pretendToBeVisual:true, url:'https://krate.example/', referrer});
  const intro = window.document.querySelector('[data-home-intro]');
  const timers = new Map();
  let now = 0;
  Object.defineProperty(window.performance, 'now', {value:() => now});
  Object.defineProperty(window.document, 'readyState', {value:'interactive'});
  const fontCalls = [];
  const fontJobs = [];
  const faceNames = [];
  if (fontFaces) window.FontFace = class {
    constructor(name) {this.name=name;faceNames.push(name);}
    load() {return new window.Promise(resolve=>fontJobs.push({resolve:()=>resolve(this)}));}
  };
  if (fontApi) Object.defineProperty(window.document, 'fonts', {value:{add() {}, load(font) {
    fontCalls.push(font);
    return ready ? window.Promise.resolve([]) : new window.Promise((resolve,reject) => fontJobs.push({resolve,reject}));
  }}});
  window.matchMedia = () => Object.assign(new window.EventTarget(), {matches:reduced});
  window.setTimeout = (callback, delay) => { timers.set(delay, {callback, due:now + delay}); return delay; };
  window.clearTimeout = delay => timers.delete(delay);
  if (seen) window.sessionStorage.setItem('krate-home-intro-seen', '1');
  window.eval(script);
  return {window, intro, timers, fontCalls, fontJobs, faceNames, tick(delay) {
    const timer = timers.get(delay);
    assert.ok(timer, 'expected timer ' + delay);
    timers.delete(delay);
    now = timer.due;
    timer.callback();
  }};
}

const settle = () => new Promise(resolve => setImmediate(resolve));

test('cached fonts still leave time for the intro and then release homepage motion', async () => {
  const {window, intro, timers, tick} = setup({ready:true});
  assert.equal(intro.hidden, false);
  assert.equal(intro.dataset.phase, 'loading');
  let resumed = false;
  window.document.addEventListener('krate-home-intro-done', () => { resumed = true; });
  const root = window.document.documentElement;
  assert.equal(root.hasAttribute('data-home-intro-active'), true);
  await settle();
  assert.equal(intro.dataset.phase, 'loading');
  tick(1600);
  assert.equal(intro.dataset.phase, 'complete');
  tick(600);
  assert.equal(intro.dataset.phase, 'leaving');
  const end = new window.Event('animationend', {bubbles:true});
  Object.defineProperty(end, 'animationName', {value:'home-intro-exit'});
  intro.querySelector('.home-intro-track').dispatchEvent(end);
  assert.equal(intro.isConnected, true);
  intro.dispatchEvent(end);
  assert.equal(intro.isConnected, false);
  assert.equal(root.hasAttribute('data-home-intro-active'), false);
  assert.equal(resumed, true);
  assert.equal(timers.size, 0);
  window.close();
});

test('homepage waits for its font requests even when the window load event fires', async () => {
  const {window, intro, fontCalls, fontJobs, tick} = setup();
  assert.deepEqual(fontCalls, ['400 16px Montserrat', '400 16px DotGothic16', '700 16px Montserrat', '400 16px DotGothic16']);
  tick(1600);
  window.dispatchEvent(new window.Event('load'));
  fontJobs[0].reject(new Error('font unavailable'));
  await settle();
  assert.equal(intro.dataset.phase, 'loading');
  for (const job of fontJobs.slice(1)) job.resolve([]);
  await settle();
  assert.equal(intro.dataset.phase, 'complete');
  tick(600);
  tick(1800);
  assert.equal(intro.isConnected, false);
  window.close();
});

test('font timeout or unsupported font API releases the homepage', () => {
  for (const fontApi of [true, false]) {
    const {window, intro, timers, tick} = setup({fontApi});
    tick(1600);
    if (fontApi) {
      assert.equal(intro.dataset.phase, 'loading');
      tick(15000);
    }
    assert.equal(intro.dataset.phase, 'complete');
    tick(600);
    tick(1800);
    assert.equal(intro.isConnected, false);
    assert.equal(timers.size, 0);
    window.close();
  }
});

test('only homepage fonts receive explicit preload hints', () => {
  const {window} = setup({seen: true});
  const fonts = [...window.document.querySelectorAll('link[rel="preload"]')];
  assert.deepEqual(fonts.map(link => link.getAttribute('href')), [
    '/fonts/montserrat-latin.woff2', '/fonts/dotgothic16-home.woff2',
  ]);
  assert.ok(fonts.every(link => link.getAttribute('as') === 'font' && link.hasAttribute('crossorigin')));
  window.close();
});

test('pointer and keyboard input leave the intro visible and the page inert', () => {
  const {window, intro, timers} = setup();
  const main = window.document.querySelector('main');
  assert.equal(main.hasAttribute('inert'), true);
  intro.dispatchEvent(new window.Event('pointerdown', {bubbles:true}));
  window.dispatchEvent(new window.KeyboardEvent('keydown', {key:'Escape'}));
  assert.equal(intro.isConnected, true);
  assert.equal(intro.dataset.phase, 'loading');
  window.dispatchEvent(new window.Event('pagehide'));
  assert.equal(intro.isConnected, false);
  assert.equal(main.hasAttribute('inert'), false);
  assert.equal(timers.size, 0);
  window.close();
});

test('the intro skips revisits, internal navigation and reduced motion', () => {
  for (const options of [{seen:true}, {referrer:'https://krate.example/news/'}, {reduced:true}]) {
    const {window, intro, timers} = setup(options);
    assert.equal(intro.hidden, true);
    assert.equal(timers.size, 0);
    window.close();
  }

  const {window, intro} = setup({referrer:'https://other.example/'});
  assert.equal(intro.hidden, false);
  assert.equal(window.sessionStorage.getItem('krate-home-intro-seen'), '1');
  window.close();
});


test('entry waits for active typefaces from other pages without loading piano audio', async () => {
  const {window,intro,fontJobs,faceNames,tick}=setup({fontFaces:true});
  assert.equal(faceNames.length,5);
  tick(1600);
  for(const job of fontJobs.slice(5))job.resolve([]);
  await settle();
  assert.equal(intro.dataset.phase,'loading');
  for(const job of fontJobs.slice(0,5))job.resolve();
  await settle();
  assert.equal(intro.dataset.phase,'complete');
  assert.ok(!script.includes('/audio/'));
  window.close();
});
