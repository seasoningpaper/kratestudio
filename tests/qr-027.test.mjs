import {createRequestHandler} from '../scripts/serve-local.mjs';
const dispatch = await createRequestHandler();
import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{JSDOM}from'jsdom';import jsQR from'jsqr';import{Resvg}from'@resvg/resvg-js';
import{payload,matrix,svgFor,standalone,embedCode}from'../apps/portal/qr-core.mjs';
import{PNG}from'pngjs';
const cases=[['url',{content:'https://example.com/你好?q=coffee&x=2'}],['text',{content:'晴天咖啡社 ☕ 你好\n<script>alert(1)</script>'}],['wifi',{ssid:'Krate;:Test',auth:'WPA',password:'test;123\\:',hidden:true}],['app',{content:'https://apps.apple.com/tw/app/id123456'}],['social',{content:'https://www.facebook.com/example'}],['email',{address:'hello@example.com',subject:'你好',body:'喝咖啡嗎？'}],['tel',{phone:'+886 912-345-678'}]];
for(const[type,fields]of cases)for(const style of['square','dots','rounded','texture'])test(`independent QR image decode ${type}/${style}`,()=>{const text=payload(type,fields),svg=svgFor(matrix(text,'M'),style,640),png=PNG.sync.read(new Resvg(svg).render().asPng()),decoded=jsQR(new Uint8ClampedArray(png.data),png.width,png.height);assert.equal(decoded?.data,text)});
for(const level of['L','M','Q','H'])test('decode correction '+level,()=>{const text='https://example.com/?q=Krate中文',svg=svgFor(matrix(text,level),'square',320),png=PNG.sync.read(new Resvg(svg).render().asPng());assert.equal(jsQR(new Uint8ClampedArray(png.data),png.width,png.height)?.data,text)});
test('validation and escaping',()=>{assert.throws(()=>payload('url',{content:'javascript:alert(1)'}));assert.throws(()=>payload('url',{content:'https://u:p@example.com'}));assert.throws(()=>matrix('x'.repeat(3000)));assert.throws(()=>matrix('x'.repeat(2000),'H'));assert.throws(()=>payload('wifi',{ssid:'test',auth:'WPA'}));assert.equal(payload('wifi',{ssid:'x;y',auth:'nopass'}),'WIFI:T:nopass;S:x\\;y;P:;H:false;;');assert.ok(!standalone(svgFor(matrix('<script>alert(1)</script>'))).includes('<script>'));assert.ok(embedCode('https://example.com','a&b',320,'M','square').includes('data=a%26b'));});
const pages=JSON.parse(await readFile('apps/portal/pages.json'));const script=(await readFile('apps/portal/qr.js','utf8')).replace(/^import.*\n/,'');
async function setup(){const dom=new JSDOM(pages['/tools/qr-code/'],{url:'https://test/tools/qr-code/',runScripts:'outside-only'});Object.assign(dom.window,{payload,matrix,svgFor,standalone,embedCode});dom.window.eval(script);return dom.window;}
test('real form generate, stale download clearing, Wi-Fi no embed, reset',async()=>{const w=await setup(),d=w.document,f=d.querySelector('form'),type=f.elements.type;f.elements.content.value='https://example.com/';f.dispatchEvent(new w.Event('submit',{cancelable:true}));assert.ok(d.querySelector('[data-qr-preview] svg'));assert.equal(d.querySelector('[data-download]').disabled,false);f.elements.content.value='';f.dispatchEvent(new w.Event('input'));assert.equal(d.querySelector('[data-download]').disabled,true);type.value='wifi';type.dispatchEvent(new w.Event('change'));f.elements.ssid.value='Test';f.elements.password.value='fixture-only';f.dispatchEvent(new w.Event('submit',{cancelable:true}));assert.ok(d.querySelector('[data-qr-preview] svg'));assert.equal(d.querySelector('[data-embed]').disabled,true);f.reset();await new Promise(r=>setTimeout(r,0));assert.equal(f.elements.type.value,'url');assert.equal(d.querySelector('[data-download]').disabled,true);w.close()});
test('QR generator stays discoverable and its embed has a dedicated entry',()=>{
 const {window}=new JSDOM(pages['/tools/']);
 assert.equal(window.document.querySelectorAll('.tool-row[href="/tools/qr-code/"]').length,1);
 assert.ok(pages['/tools/qr-code/embed/']);
 window.close();
});
test('generated embed renders a scannable code without mascot resources', async t => {
 const content = 'https://example.com/測試?x=1&y=2';
 const container = new JSDOM(embedCode('https://test', content, 320, 'M', 'square'));
 t.after(() => container.window.close());
 const url = container.window.document.querySelector('iframe').src;
 const response = await dispatch(new Request(url));
 assert.equal(response.status, 200);
 const dom = new JSDOM(await response.text(), {url, runScripts: 'outside-only'});
 t.after(() => dom.window.close());
 assert.deepEqual([...dom.window.document.querySelectorAll('script[src], link[rel=stylesheet]')]
  .map(element => element.getAttribute('src') ?? element.getAttribute('href')), ['/qr.css', '/qr.js']);
 Object.assign(dom.window, {payload, matrix, svgFor, standalone, embedCode});
 dom.window.eval(script);
 const svg = dom.window.document.querySelector('[data-qr-embed] svg');
 assert.ok(svg);
 const png = PNG.sync.read(new Resvg(svg.outerHTML).render().asPng());
 assert.equal(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data, content);

 const main = await dispatch(new Request('https://test/tools/qr-code/'));
 assert.match(await main.text(), /home-mascot\.js/);
});
test('SVG and standalone HTML download blobs contain scannable vector output',async()=>{const w=await setup(),d=w.document,f=d.querySelector('form'),blobs=[];w.Blob=Blob;w.URL.createObjectURL=b=>(blobs.push(b),'blob:test');w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=function(){};f.elements.content.value='https://example.com/';f.dispatchEvent(new w.Event('submit',{cancelable:true}));d.querySelector('[data-download=svg]').click();d.querySelector('[data-download=html]').click();assert.equal(blobs.length,2);assert.equal(blobs[0].type,'image/svg+xml');assert.equal(blobs[1].type,'text/html;charset=utf-8');const html=await blobs[1].text();assert.ok(html.startsWith('<!doctype html>'));assert.equal(new JSDOM(html).window.document.querySelectorAll('svg').length,1);assert.equal(new JSDOM(html).window.document.querySelectorAll('script,iframe,img').length,0);w.close()});
