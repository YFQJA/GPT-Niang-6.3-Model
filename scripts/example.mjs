// Run locally with Node.js. No third-party install or server required.
import {readFile} from 'node:fs/promises';
import {modelURL, parseGPTNiang} from '../model/index.js';
import {Box3, Vector3} from '../viewer/lib/three.module.min.js';
const file = await readFile(modelURL);
const scene = await parseGPTNiang(file.buffer.slice(file.byteOffset, file.byteOffset+file.byteLength));
console.log('Height (m)', new Box3().setFromObject(scene).getSize(new Vector3()).y);
console.log('Parts', scene.children[0].children.map(part => part.name));
