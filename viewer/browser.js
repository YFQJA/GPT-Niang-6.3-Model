// Classic-script API for local files as well as static hosting.
import * as THREE from './lib/three.module.min.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { reorder } from './planes.js';
export { THREE };
export { studio } from './render.js';

const base = new URL('.', document.currentScript.src);
const url = new URL('../model/GPT-Niang-6.3.glb', base);
let pending;

function payload() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('model.js', base).href;
    script.onerror = () => {
      script.remove();
      reject(new Error('Cannot open offline/model.js'));
    };
    script.onload = () => {
      script.remove();
      const data = globalThis.__GPT_NIANG_63__;
      delete globalThis.__GPT_NIANG_63__;
      if (!data) reject(new Error('Missing model data'));
      else resolve(data);
    };
    document.head.appendChild(script);
  });
}

async function decompress(onProgress) {
  if (!globalThis.DecompressionStream) throw new Error('DecompressionStream unavailable');
  const {chunks,size,hash} = await payload();
  const packed = chunks.map((b64,i) => {
    const text = atob(b64);
    const bytes = new Uint8Array(text.length);
    for(let j = 0; j < text.length; j++) bytes[j] = text.charCodeAt(j);
    chunks[i] = '';
    return bytes;
  });
  const stream = new Blob(packed).stream().pipeThrough(new DecompressionStream('gzip'));
  const reader = stream.getReader(), bytes = new Uint8Array(size);
  let offset = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    bytes.set(value, offset);
    offset += value.length;
    onProgress?.(offset / size);
  }
  if (offset !== size) throw new Error('Truncated model data');
  reorder(bytes, true);
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
    if (hex !== hash) throw new Error('Offline model checksum failed');
  }
  return bytes.buffer;
}

// Independently parsed instances have their own scene graph and materials.
export function bytes(onProgress) {
  if (!pending) {
    pending = decompress(onProgress).catch(async err => {
      if (url.protocol === 'file:') throw err;
      const source = await fetch(url);
      if (!source.ok) throw err;
      return source.arrayBuffer();
    }).finally(()=>{ pending = null; });
  }
  return pending;
}
export async function load(onProgress) {
  const gltf = await new GLTFLoader().parseAsync(await bytes(onProgress), '');
  return gltf.scene;
}
