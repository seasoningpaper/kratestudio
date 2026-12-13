import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createRequestHandler} from './serve-local.mjs';
const dispatch = await createRequestHandler();
import {assetPath} from './asset-path.mjs';

const root = 'dist';
const origin = 'https://koi.test';
let count = 0;

async function verifyAssets(dir) {
  for (const entry of await readdir(dir, {withFileTypes: true})) {
    if (dir === root && ['server', '.openai'].includes(entry.name)) continue;
    const file = join(dir, entry.name);
    if (entry.isDirectory()) {
      await verifyAssets(file);
      continue;
    }
    const path = '/' + assetPath(root, file).split('/').map(encodeURIComponent).join('/');
    const response = await dispatch(new Request(origin + path));
    assert.equal(response.status, 200, path);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), await readFile(file), path);
    count++;
  }
}

await verifyAssets(root);
for (const [path, file] of [['/', 'index.html'], ['/maker/04012r4/local/', 'maker/04012r4/local/index.html']]) {
  const response = await dispatch(new Request(origin + path));
  assert.equal(response.status, 200, path);
  assert.equal(await response.text(), await readFile(join(root, file), 'utf8'), path);
}
console.log(JSON.stringify({assetCount: count, allAssetsExact: true, scope: 'local Vercel static routing'}, null, 2));
