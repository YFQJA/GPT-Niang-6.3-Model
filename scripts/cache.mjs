import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';
import { reorder } from '../viewer/planes.js';

const file = 'model/GPT-Niang-6.3.glb', cache = 'offline/model.js';
const glb = readFileSync(file);
const header = 'globalThis.__GPT_NIANG_63__=';
const hash = createHash('sha256').update(glb).digest('hex');
if (!process.argv.includes('--check')) {
  const gzip = gzipSync(reorder(new Uint8Array(glb)), {level: 6});
  const chunks = [];
  // Keep individual source strings small enough for browser parsers.
  for (let i = 0; i < gzip.length; i += 393216) {
    chunks.push(gzip.subarray(i, i + 393216).toString('base64'));
  }
  const data = {hash, size: glb.length, chunks};
  writeFileSync(cache, header + JSON.stringify(data) + ';\n');
}
const content = readFileSync(cache, 'utf8').trim();
assert(content.startsWith(header) && content.endsWith(';'));
const info = JSON.parse(content.slice(header.length, -1));
assert.equal(info.hash, hash, 'Stale offline cache. Run node scripts/cache.mjs');
assert.equal(info.size, glb.length);
const zipped = Buffer.concat(info.chunks.map(s => Buffer.from(s, 'base64')));
const recovered = reorder(gunzipSync(zipped), true);
assert.equal(Buffer.compare(glb, recovered), 0);
console.log('Offline cache verified:', content.length, 'bytes. GLB SHA256:', hash);
